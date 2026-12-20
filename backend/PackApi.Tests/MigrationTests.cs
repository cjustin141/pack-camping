using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Microsoft.Extensions.DependencyInjection;
using PackApi.Data;
using PackApi.Entities;

namespace PackApi.Tests;

public class ExistingGearDatabase : AccountDatabase
{
    protected override async Task PrepareDatabaseAsync(ApplicationDbContext db)
    {
        await db.GetService<IMigrator>().MigrateAsync("20261125060232_InitialCreate");
        db.Gear.Add(new Gear { OwnerId = 0, Name = "Tent", Category = "Shelter" });
        await db.SaveChangesAsync();
        await base.PrepareDatabaseAsync(db);
    }
}

public class MigrationTests(ExistingGearDatabase app) : IClassFixture<ExistingGearDatabase>
{
    [Fact]
    public async Task UpgradingGearDatabasePreservesLegacyRows()
    {
        using var scope = app.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        var gear = await db.Gear.SingleAsync();
        Assert.Equal("Tent", gear.Name);
        Assert.Equal("Shelter", gear.Category);
        Assert.Equal(0, gear.OwnerId);
        Assert.False(await db.Trips.AnyAsync());
        Assert.False(await db.TripMembers.AnyAsync());
    }
}
