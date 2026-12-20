using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Npgsql;
using PackApi.Data;
using PackApi.Entities;

namespace PackApi.Tests;

public class TripTests(AccountDatabase app) : IClassFixture<AccountDatabase>
{
    private const string Trips = "/api/trips";
    private const string Header = "X-CSRF-TOKEN";
    private static readonly Payload Valid = new(" Camp ", " Lake ", "2020-01-01", "2020-01-01", " Tent ");
    private record Payload(string Name, string Destination, string? StartDate, string EndDate,
        string? Notes, int OwnerId = -1, int Id = -1, bool IsOwner = false);

    private static async Task Token(HttpClient client)
    {
        var csrf = await client.GetFromJsonAsync<Dictionary<string, string>>("/api/auth/csrf");
        client.DefaultRequestHeaders.Remove(Header);
        client.DefaultRequestHeaders.Add(Header, csrf!["token"]);
    }

    private static async Task<int> SignIn(HttpClient client)
    {
        await Token(client);
        var credentials = new { email = $"{Guid.NewGuid():N}@example.test", password = "Camp#2027" };
        (await client.PostAsJsonAsync("/api/auth/register", credentials)).EnsureSuccessStatusCode();
        var login = await client.PostAsJsonAsync("/api/auth/login", credentials);
        login.EnsureSuccessStatusCode();
        await Token(client);
        return (await login.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetInt32();
    }

    private static async Task<JsonElement> Create(HttpClient client, Payload body)
    {
        var response = await client.PostAsJsonAsync(Trips, body);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var detail = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal($"{Trips}/{detail.GetProperty("id")}", response.Headers.Location!.AbsolutePath);
        var saved = await client.GetFromJsonAsync<JsonElement>(response.Headers.Location);
        Assert.True(JsonElement.DeepEquals(detail, saved));
        return detail;
    }

    [Fact]
    public async Task OnlyOwnersCanWriteAndOnlyParticipantsCanRead()
    {
        using var alice = app.Browser();
        using var bob = app.Browser();
        using var casey = app.Browser();
        using var anonymous = app.Browser();
        await SignIn(alice);
        var bobId = await SignIn(bob);
        var memberId = await SignIn(casey);
        await Token(anonymous);
        var body = Valid with { OwnerId = bobId };
        var trip = await Create(alice, body);
        var id = trip.GetProperty("id").GetInt32();
        Assert.True(id > 0);
        Assert.True(trip.GetProperty("isOwner").GetBoolean());
        Assert.Equal("Camp", trip.GetProperty("name").GetString());
        Assert.Equal("Lake", trip.GetProperty("destination").GetString());
        Assert.Equal("Tent", trip.GetProperty("notes").GetString());
        var url = $"{Trips}/{id}";
        using var scope = app.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        db.TripMembers.Add(new TripMember { TripId = id, UserId = memberId });
        await db.SaveChangesAsync();

        foreach (var client in new[] { alice, casey })
        {
            var summary = Assert.Single((await client.GetFromJsonAsync<JsonElement[]>(Trips))!);
            Assert.Equal(id, summary.GetProperty("id").GetInt32());
            Assert.False(summary.TryGetProperty("notes", out _));
            Assert.Equal(client == alice, summary.GetProperty("isOwner").GetBoolean());
        }
        var shared = await casey.GetFromJsonAsync<JsonElement>(url);
        Assert.False(shared.GetProperty("isOwner").GetBoolean());
        Assert.Equal("Tent", shared.GetProperty("notes").GetString());
        Assert.Empty((await bob.GetFromJsonAsync<JsonElement[]>(Trips))!);
        Assert.Equal(HttpStatusCode.NotFound, (await bob.GetAsync(url)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await anonymous.GetAsync(Trips)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await anonymous.GetAsync(url)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await anonymous.PostAsJsonAsync(Trips, body)).StatusCode);

        var edit = body with { Name = "Renamed", EndDate = "2020-01-03", Notes = "  " };
        foreach (var (client, expected) in new[] { (casey, HttpStatusCode.Forbidden),
            (bob, HttpStatusCode.NotFound), (anonymous, HttpStatusCode.Unauthorized) })
        {
            Assert.Equal(expected, (await client.PutAsJsonAsync(url, edit)).StatusCode);
            Assert.Equal(expected, (await client.DeleteAsync(url)).StatusCode);
        }
        Assert.True(JsonElement.DeepEquals(trip, await alice.GetFromJsonAsync<JsonElement>(url)));
        Assert.Equal(HttpStatusCode.NoContent, (await alice.PutAsJsonAsync(url, edit)).StatusCode);
        var changed = await alice.GetFromJsonAsync<JsonElement>(url);
        Assert.True(changed.GetProperty("isOwner").GetBoolean());
        Assert.Equal("Renamed", changed.GetProperty("name").GetString());
        Assert.Equal("2020-01-03", changed.GetProperty("endDate").GetString());
        Assert.Equal(JsonValueKind.Null, changed.GetProperty("notes").ValueKind);

        await Create(alice, Valid);
        Assert.Equal(HttpStatusCode.NoContent, (await alice.DeleteAsync(url)).StatusCode);
        Assert.False(await db.TripMembers.AnyAsync(m => m.TripId == id));
        Assert.Single((await alice.GetFromJsonAsync<JsonElement[]>(Trips))!);
        Assert.Equal(HttpStatusCode.NotFound, (await alice.GetAsync(url)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await alice.PutAsJsonAsync(url, edit)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await alice.DeleteAsync(url)).StatusCode);
    }

    [Fact]
    public async Task InvalidWritesDoNotChangeTrips()
    {
        using var client = app.Browser();
        await SignIn(client);
        var trip = await Create(client, Valid);
        var url = $"{Trips}/{trip.GetProperty("id")}";
        foreach (var invalid in new[] { Valid with { Name = " " }, Valid with { Destination = "" },
            Valid with { StartDate = null }, Valid with { EndDate = "2020-02-31" },
            Valid with { StartDate = "2020-01-02" } })
        {
            var response = await client.PostAsJsonAsync(Trips, invalid);
            Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
            Assert.True((await response.Content.ReadFromJsonAsync<JsonElement>()).TryGetProperty("errors", out _));
            Assert.Equal(HttpStatusCode.BadRequest, (await client.PutAsJsonAsync(url, invalid)).StatusCode);
        }
        client.DefaultRequestHeaders.Remove(Header);
        Assert.Equal(HttpStatusCode.BadRequest, (await client.PostAsJsonAsync(Trips, Valid)).StatusCode);
        client.DefaultRequestHeaders.Add(Header, "wrong");
        Assert.Equal(HttpStatusCode.BadRequest, (await client.PutAsJsonAsync(url, Valid with { Name = "X" })).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await client.DeleteAsync(url)).StatusCode);
        Assert.Single((await client.GetFromJsonAsync<JsonElement[]>(Trips))!);
        Assert.True(JsonElement.DeepEquals(trip, await client.GetFromJsonAsync<JsonElement>(url)));
    }

    [Fact]
    public async Task DatabaseRejectsDuplicateMembershipAndReversedDates()
    {
        using var owner = app.Browser();
        using var member = app.Browser();
        await SignIn(owner);
        var user = await SignIn(member);
        var id = (await Create(owner, Valid)).GetProperty("id").GetInt32();
        using var scope = app.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        db.TripMembers.Add(new TripMember { TripId = id, UserId = user });
        await db.SaveChangesAsync();
        db.ChangeTracker.Clear();
        db.TripMembers.Add(new TripMember { TripId = id, UserId = user });
        var duplicate = await Assert.ThrowsAsync<DbUpdateException>(() => db.SaveChangesAsync());
        Assert.Equal(PostgresErrorCodes.UniqueViolation, Assert.IsType<PostgresException>(duplicate.InnerException).SqlState);
        db.ChangeTracker.Clear();
        var trip = await db.Trips.SingleAsync(t => t.Id == id);
        trip.EndDate = trip.StartDate.AddDays(-1);
        var reversed = await Assert.ThrowsAsync<DbUpdateException>(() => db.SaveChangesAsync());
        Assert.Equal(PostgresErrorCodes.CheckViolation, Assert.IsType<PostgresException>(reversed.InnerException).SqlState);
    }
}
