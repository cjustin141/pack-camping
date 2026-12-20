using Microsoft.EntityFrameworkCore;
using PackApi.DTOs.Trips;
using PackApi.Entities;
using PackApi.Repositories;

namespace PackApi.Services;

public enum TripWriteResult { Saved, NotFound, Forbidden }

public class TripService
{
    private readonly TripRepository _repository;

    public TripService(TripRepository repository)
    {
        _repository = repository;
    }

    public Task<List<Trip>> ListAsync(int userId) => _repository.ListAsync(userId);
    public Task<Trip?> FindAsync(int userId, int id) => _repository.FindAsync(userId, id);

    public async Task<Trip> CreateAsync(int userId, TripRequest request)
    {
        var trip = new Trip { OwnerId = userId };
        Apply(trip, request);
        _repository.Add(trip);
        await _repository.SaveAsync();
        return trip;
    }

    public Task<TripWriteResult> UpdateAsync(int userId, int id, TripRequest request) =>
        WriteAsync(userId, id, trip => Apply(trip, request));

    public Task<TripWriteResult> DeleteAsync(int userId, int id) =>
        WriteAsync(userId, id, _repository.Remove);

    private async Task<TripWriteResult> WriteAsync(int userId, int id, Action<Trip> change)
    {
        var trip = await FindAsync(userId, id);
        if (trip is null) return TripWriteResult.NotFound;
        if (trip.OwnerId != userId) return TripWriteResult.Forbidden;

        change(trip);
        try
        {
            await _repository.SaveAsync();
            return TripWriteResult.Saved;
        }
        catch (DbUpdateConcurrencyException)
        {
            // The trip was deleted between the lookup and the write.
            return TripWriteResult.NotFound;
        }
    }

    private static void Apply(Trip trip, TripRequest request)
    {
        trip.Name = request.Name.Trim();
        trip.Destination = request.Destination.Trim();
        trip.StartDate = request.StartDate!.Value;
        trip.EndDate = request.EndDate!.Value;
        trip.Notes = string.IsNullOrWhiteSpace(request.Notes) ? null : request.Notes.Trim();
    }
}
