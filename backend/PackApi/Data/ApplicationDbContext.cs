using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using PackApi.Entities;

namespace PackApi.Data
{
    public class ApplicationDbContext : IdentityDbContext<IdentityUser<int>, IdentityRole<int>, int>
    {
        public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options)
            : base(options) { }

        public DbSet<Gear> Gear { get; set; }
        public DbSet<Trip> Trips => Set<Trip>();
        public DbSet<TripMember> TripMembers => Set<TripMember>();

        protected override void OnModelCreating(ModelBuilder builder)
        {
            base.OnModelCreating(builder);
            builder.Entity<IdentityUser<int>>().HasIndex(u => u.NormalizedEmail).IsUnique();

            var trips = builder.Entity<Trip>();
            trips.HasOne<IdentityUser<int>>().WithMany().HasForeignKey(t => t.OwnerId)
                .OnDelete(DeleteBehavior.Restrict);
            trips.ToTable(table => table.HasCheckConstraint("CK_Trips_DateRange", "\"EndDate\" >= \"StartDate\""));

            var members = builder.Entity<TripMember>();
            members.HasKey(m => new { m.TripId, m.UserId });
            members.HasIndex(m => new { m.UserId, m.TripId });
            members.HasOne<Trip>().WithMany(t => t.Members).HasForeignKey(m => m.TripId)
                .OnDelete(DeleteBehavior.Cascade);
            members.HasOne<IdentityUser<int>>().WithMany().HasForeignKey(m => m.UserId);
        }
    }
}
