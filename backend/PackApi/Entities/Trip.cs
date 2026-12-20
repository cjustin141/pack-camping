namespace PackApi.Entities;

public class Trip
{
    public int Id { get; set; }
    public int OwnerId { get; init; }
    public string Name { get; set; } = "";
    public string Destination { get; set; } = "";
    public DateOnly StartDate { get; set; }
    public DateOnly EndDate { get; set; }
    public string? Notes { get; set; }
    public ICollection<TripMember> Members { get; } = new List<TripMember>();
}
