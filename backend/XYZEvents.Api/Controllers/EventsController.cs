using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using XYZEvents.Api.Data;
using XYZEvents.Api.DTOs;
using XYZEvents.Api.Models;

namespace XYZEvents.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class EventsController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    [AllowAnonymous]
    public async Task<IActionResult> GetAll([FromQuery] bool includeDrafts = false)
    {
        var isManager = User.IsInRole("SuperAdmin") || User.IsInRole("EventOrganiser");
        var query = db.Events.Include(e => e.Organiser).AsQueryable();
        if (!isManager || !includeDrafts) query = query.Where(e => e.Status == EventStatuses.Published);
        if (User.IsInRole("EventOrganiser") && !User.IsInRole("SuperAdmin"))
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            query = query.Where(e => e.OrganiserId == userId || e.Status == EventStatuses.Published);
        }
        var events = await query.OrderBy(e => e.StartAtUtc).ToListAsync();
        return Ok(await ToDtos(events));
    }

    [HttpGet("{id:int}")]
    [AllowAnonymous]
    public async Task<IActionResult> GetById(int id)
    {
        var item = await db.Events.Include(e => e.Organiser).FirstOrDefaultAsync(e => e.Id == id);
        if (item is null) return NotFound();
        if (item.Status != EventStatuses.Published &&
            !(User.IsInRole("SuperAdmin") || (User.IsInRole("EventOrganiser") &&
              item.OrganiserId == User.FindFirstValue(ClaimTypes.NameIdentifier))))
            return NotFound();
        return Ok((await ToDtos(new[] { item })).First());
    }

    [HttpPost]
    [Authorize(Roles = "SuperAdmin,EventOrganiser")]
    public async Task<IActionResult> Create(EventRequest request)
    {
        var validation = Validate(request);
        if (validation is not null) return BadRequest(new { message = validation });
        var item = new EventItem
        {
            Title = request.Title.Trim(), Description = request.Description.Trim(),
            Category = request.Category.Trim(), Venue = request.Venue.Trim(),
            StartAtUtc = DateTime.SpecifyKind(request.StartAtUtc, DateTimeKind.Utc),
            EndAtUtc = DateTime.SpecifyKind(request.EndAtUtc, DateTimeKind.Utc),
            Capacity = request.Capacity,
            OrganiserId = User.FindFirstValue(ClaimTypes.NameIdentifier)!
        };
        db.Events.Add(item);
        await db.SaveChangesAsync();
        await db.Entry(item).Reference(e => e.Organiser).LoadAsync();
        return CreatedAtAction(nameof(GetById), new { id = item.Id }, (await ToDtos(new[] { item })).First());
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = "SuperAdmin,EventOrganiser")]
    public async Task<IActionResult> Update(int id, EventRequest request)
    {
        var item = await db.Events.Include(e => e.Organiser).FirstOrDefaultAsync(e => e.Id == id);
        if (item is null) return NotFound();
        if (!CanManage(item)) return Forbid();
        var validation = Validate(request);
        if (validation is not null) return BadRequest(new { message = validation });
        var confirmed = await db.Bookings.CountAsync(b => b.EventItemId == id && b.Status == BookingStatuses.Confirmed);
        if (request.Capacity < confirmed)
            return BadRequest(new { message = $"Capacity cannot be lower than the {confirmed} confirmed bookings." });
        item.Title = request.Title.Trim(); item.Description = request.Description.Trim();
        item.Category = request.Category.Trim(); item.Venue = request.Venue.Trim();
        item.StartAtUtc = DateTime.SpecifyKind(request.StartAtUtc, DateTimeKind.Utc);
        item.EndAtUtc = DateTime.SpecifyKind(request.EndAtUtc, DateTimeKind.Utc);
        item.Capacity = request.Capacity; item.UpdatedAtUtc = DateTime.UtcNow;
        await db.SaveChangesAsync();
        return Ok((await ToDtos(new[] { item })).First());
    }

    [HttpPatch("{id:int}/publish")]
    [Authorize(Roles = "SuperAdmin,EventOrganiser")]
    public async Task<IActionResult> Publish(int id)
    {
        var item = await db.Events.FindAsync(id);
        if (item is null) return NotFound();
        if (!CanManage(item)) return Forbid();
        if (item.Status == EventStatuses.Cancelled) return BadRequest(new { message = "Cancelled events cannot be published." });
        item.Status = EventStatuses.Published;
        item.UpdatedAtUtc = DateTime.UtcNow;
        await db.SaveChangesAsync();
        return Ok(new { message = "Event published." });
    }

    [HttpPatch("{id:int}/cancel")]
    [Authorize(Roles = "SuperAdmin,EventOrganiser")]
    public async Task<IActionResult> Cancel(int id)
    {
        var item = await db.Events.FindAsync(id);
        if (item is null) return NotFound();
        if (!CanManage(item)) return Forbid();
        item.Status = EventStatuses.Cancelled;
        item.UpdatedAtUtc = DateTime.UtcNow;
        var active = await db.Bookings.Where(b => b.EventItemId == id &&
            (b.Status == BookingStatuses.Confirmed || b.Status == BookingStatuses.Waitlisted)).ToListAsync();
        foreach (var booking in active)
        {
            booking.Status = BookingStatuses.Cancelled;
            booking.CancelledAtUtc = DateTime.UtcNow;
        }
        await db.SaveChangesAsync();
        return Ok(new { message = "Event and active bookings cancelled." });
    }

    private bool CanManage(EventItem item) =>
        User.IsInRole("SuperAdmin") || item.OrganiserId == User.FindFirstValue(ClaimTypes.NameIdentifier);

    private static string? Validate(EventRequest r)
    {
        if (string.IsNullOrWhiteSpace(r.Title) || r.Title.Length > 160) return "Title is required (maximum 160 characters).";
        if (string.IsNullOrWhiteSpace(r.Category)) return "Category is required.";
        if (string.IsNullOrWhiteSpace(r.Venue)) return "Venue is required.";
        if (r.Capacity < 1 || r.Capacity > 100000) return "Capacity must be between 1 and 100000.";
        if (r.EndAtUtc <= r.StartAtUtc) return "End time must be after start time.";
        return null;
    }

    private async Task<List<EventDto>> ToDtos(IEnumerable<EventItem> items)
    {
        var list = items.ToList();
        var ids = list.Select(e => e.Id).ToArray();
        var counts = await db.Bookings.Where(b => ids.Contains(b.EventItemId))
            .GroupBy(b => new { b.EventItemId, b.Status })
            .Select(g => new { g.Key.EventItemId, g.Key.Status, Count = g.Count() }).ToListAsync();
        return list.Select(e => new EventDto(e.Id, e.Title, e.Description, e.Category, e.Venue,
            e.StartAtUtc, e.EndAtUtc, e.Capacity,
            counts.Where(c => c.EventItemId == e.Id && c.Status == BookingStatuses.Confirmed).Sum(c => c.Count),
            counts.Where(c => c.EventItemId == e.Id && c.Status == BookingStatuses.Waitlisted).Sum(c => c.Count),
            e.Status, e.Organiser?.FullName ?? "Organiser")).ToList();
    }
}
