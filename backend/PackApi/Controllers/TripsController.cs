using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using PackApi.DTOs.Trips;
using PackApi.Services;

namespace PackApi.Controllers;

[ApiController]
[Route("api/trips")]
[Authorize]
[AutoValidateAntiforgeryToken]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
[ProducesResponseType(401)]
public class TripsController : ControllerBase
{
    private readonly TripService _service;
    private int CallerId => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    public TripsController(TripService service)
    {
        _service = service;
    }

    [HttpGet]
    [ProducesResponseType<TripSummary[]>(200)]
    public async Task<IActionResult> List()
    {
        var caller = CallerId;
        var trips = await _service.ListAsync(caller);
        return Ok(trips.Select(t => new TripSummary(t.Id, t.Name, t.Destination,
            t.StartDate, t.EndDate, t.OwnerId == caller)));
    }

    [HttpGet("{id:int}")]
    [ProducesResponseType<TripResponse>(200)]
    [ProducesResponseType(404)]
    public async Task<IActionResult> Detail(int id)
    {
        var trip = await _service.FindAsync(CallerId, id);
        return trip is null ? NotFound() : Ok(TripResponse.From(trip, CallerId));
    }

    [HttpPost]
    [ProducesResponseType<TripResponse>(201)]
    [ProducesResponseType<ValidationProblemDetails>(400)]
    public async Task<IActionResult> Create(TripRequest request)
    {
        var trip = await _service.CreateAsync(CallerId, request);
        return CreatedAtAction(nameof(Detail), new { id = trip.Id }, TripResponse.From(trip, CallerId));
    }

    [HttpPut("{id:int}")]
    [ProducesResponseType(204)]
    [ProducesResponseType<ValidationProblemDetails>(400)]
    [ProducesResponseType(403)]
    [ProducesResponseType(404)]
    public async Task<IActionResult> Update(int id, TripRequest request) =>
        WriteResponse(await _service.UpdateAsync(CallerId, id, request));

    [HttpDelete("{id:int}")]
    [ProducesResponseType(204)]
    [ProducesResponseType(400)]
    [ProducesResponseType(403)]
    [ProducesResponseType(404)]
    public async Task<IActionResult> Delete(int id) =>
        WriteResponse(await _service.DeleteAsync(CallerId, id));

    private IActionResult WriteResponse(TripWriteResult result) => result switch
    {
        TripWriteResult.Saved => NoContent(),
        TripWriteResult.Forbidden => Forbid(),
        _ => NotFound()
    };
}
