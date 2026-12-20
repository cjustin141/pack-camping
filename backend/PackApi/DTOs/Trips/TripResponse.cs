using PackApi.Entities;

namespace PackApi.DTOs.Trips;

public record TripSummary(int Id, string Name, string Destination, DateOnly StartDate,
    DateOnly EndDate, bool IsOwner);

public record TripResponse(int Id, string Name, string Destination, DateOnly StartDate,
    DateOnly EndDate, bool IsOwner, string? Notes)
{
    public static TripResponse From(Trip trip, int callerId) =>
        new(trip.Id, trip.Name, trip.Destination, trip.StartDate, trip.EndDate,
            trip.OwnerId == callerId, trip.Notes);
}
