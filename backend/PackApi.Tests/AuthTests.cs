using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Npgsql;
using PackApi.Data;

namespace PackApi.Tests;

public class AccountDatabase : WebApplicationFactory<Program>, IAsyncLifetime
{
    private readonly string database = $"pack_test_{Guid.NewGuid():N}";
    private string connection = "";
    private bool migrated;

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseSetting("ConnectionStrings:DefaultConnection", connection);
    }

    public async Task InitializeAsync()
    {
        var server = Environment.GetEnvironmentVariable("PACK_TEST_POSTGRES")
            ?? throw new InvalidOperationException("Set PACK_TEST_POSTGRES to a PostgreSQL test server connection string.");
        connection = new NpgsqlConnectionStringBuilder(server) { Database = database }.ConnectionString;
        using var scope = Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        Assert.Equal(database, db.Database.GetDbConnection().Database);
        await PrepareDatabaseAsync(db);
        migrated = true;
    }

    protected virtual Task PrepareDatabaseAsync(ApplicationDbContext db) => db.Database.MigrateAsync();

    async Task IAsyncLifetime.DisposeAsync()
    {
        if (!migrated) return;
        using var scope = Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        Assert.Equal(database, db.Database.GetDbConnection().Database);
        await db.Database.EnsureDeletedAsync();
    }

    public HttpClient Browser() => CreateClient(new WebApplicationFactoryClientOptions
    {
        BaseAddress = new Uri("https://localhost"),
        AllowAutoRedirect = false
    });
}

public class AuthTests(AccountDatabase app) : IClassFixture<AccountDatabase>
{
    private const string Auth = "/api/auth/";
    private const string Header = "X-CSRF-TOKEN";
    private record Account(int Id, string Email);

    private static async Task RefreshToken(HttpClient client)
    {
        var csrf = await client.GetFromJsonAsync<Dictionary<string, string>>(Auth + "csrf");
        client.DefaultRequestHeaders.Remove(Header);
        client.DefaultRequestHeaders.Add(Header, csrf!["token"]);
    }

    [Fact]
    public async Task SessionIsPrivateAndLogoutRequiresFreshToken()
    {
        using var alice = app.Browser();
        using var other = app.Browser();
        var credentials = new { email = "alice@example.test", password = "Camp#2027" };
        await RefreshToken(alice);
        Assert.Equal(HttpStatusCode.Created, (await alice.PostAsJsonAsync(Auth + "register", credentials)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await alice.GetAsync(Auth + "me")).StatusCode);

        var login = await alice.PostAsJsonAsync(Auth + "login", credentials);
        Assert.Equal(HttpStatusCode.OK, login.StatusCode);
        var account = await login.Content.ReadFromJsonAsync<Account>();
        Assert.True(account!.Id > 0);
        Assert.Equal(credentials.email, account.Email);
        Assert.Equal(account, await alice.GetFromJsonAsync<Account>(Auth + "me"));
        Assert.Equal(HttpStatusCode.Unauthorized, (await other.GetAsync(Auth + "me")).StatusCode);

        Assert.Equal(HttpStatusCode.BadRequest, (await alice.PostAsync(Auth + "logout", null)).StatusCode);
        await RefreshToken(alice);
        Assert.Equal(HttpStatusCode.NoContent, (await alice.PostAsync(Auth + "logout", null)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await alice.GetAsync(Auth + "me")).StatusCode);
    }

    [Fact]
    public async Task RegistrationValidatesPasswordAndNormalizedEmail()
    {
        using var client = app.Browser();
        await RefreshToken(client);
        var user = new { email = "bob@example.test", password = "Camp#2027" };
        var weak = await client.PostAsJsonAsync(Auth + "register", user with { password = "abc" });
        Assert.Equal(HttpStatusCode.BadRequest, weak.StatusCode);
        Assert.Contains("password", await weak.Content.ReadAsStringAsync());
        Assert.Equal(HttpStatusCode.Created, (await client.PostAsJsonAsync(Auth + "register", user)).StatusCode);
        var duplicate = await client.PostAsJsonAsync(Auth + "register", user with { email = "BOB@example.test" });
        Assert.Equal(HttpStatusCode.BadRequest, duplicate.StatusCode);
        Assert.Contains("email", await duplicate.Content.ReadAsStringAsync());

        var wrong = await client.PostAsJsonAsync(Auth + "login", user with { password = "wrong" });
        var unknown = await client.PostAsJsonAsync(Auth + "login", user with { email = "unknown@example.test" });
        Assert.Equal(HttpStatusCode.Unauthorized, wrong.StatusCode);
        Assert.Equal(wrong.StatusCode, unknown.StatusCode);
        Assert.Equal(await wrong.Content.ReadAsStringAsync(), await unknown.Content.ReadAsStringAsync());
    }

    [Theory]
    [InlineData("register")]
    [InlineData("login")]
    public async Task AnonymousWritesRequireToken(string endpoint)
    {
        using var client = app.Browser();
        var user = new { email = "casey@example.test", password = "Camp#2027" };
        Assert.Equal(HttpStatusCode.BadRequest, (await client.PostAsJsonAsync(Auth + endpoint, user)).StatusCode);
        client.DefaultRequestHeaders.Add(Header, "invalid");
        Assert.Equal(HttpStatusCode.BadRequest, (await client.PostAsJsonAsync(Auth + endpoint, user)).StatusCode);
    }
}
