using System.ComponentModel.DataAnnotations;

namespace PackApi.DTOs.Gear
{
    public record CreateGearRequest(
        int OwnerId,
        [Required] string Name,
        [Required] string Category
    );
}
