using Microsoft.EntityFrameworkCore;
using PackApi.Data;
using PackApi.Entities;

namespace PackApi.Repositories;

public class TripRepository
{
    private readonly ApplicationDbContext _db;

    public TripRepository(ApplicationDbContext db)
    {
        _db = db;
    }

    private IQueryable<Trip> VisibleTo(int userId) =>
        _db.Trips.Where(t => t.OwnerId == userId || t.Members.Any(m => m.UserId == userId));

    public Task<List<Trip>> ListAsync(int userId) =>
        VisibleTo(userId).AsNoTracking().OrderBy(t => t.Id).ToListAsync();

    public Task<Trip?> FindAsync(int userId, int id) =>
        VisibleTo(userId).SingleOrDefaultAsync(t => t.Id == id);

    public void Add(Trip trip) => _db.Trips.Add(trip);
    public void Remove(Trip trip) => _db.Trips.Remove(trip);
    public Task SaveAsync() => _db.SaveChangesAsync();
}
