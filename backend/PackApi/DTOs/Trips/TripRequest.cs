using System.ComponentModel.DataAnnotations;

namespace PackApi.DTOs.Trips;

public class TripRequest : IValidatableObject
{
    [Required] public required string Name { get; init; }
    [Required] public required string Destination { get; init; }
    [Required] public DateOnly? StartDate { get; init; }
    [Required] public DateOnly? EndDate { get; init; }
    public string? Notes { get; init; }

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (EndDate < StartDate)
            yield return new ValidationResult("End date cannot be before start date.", ["endDate"]);
    }
}
