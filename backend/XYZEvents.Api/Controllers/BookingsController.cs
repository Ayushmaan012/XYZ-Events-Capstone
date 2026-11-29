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
[Authorize]
public class BookingsController(AppDbContext db) : ControllerBase
{
    [HttpPost("{eventId:int}")]
    [Authorize(Roles = "Participant")]
    public async Task<IActionResult> Book(int eventId)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        await using var tx = await db.Database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable);
        var item = await db.Events.FirstOrDefaultAsync(e => e.Id == eventId && e.Status == EventStatuses.Published);
        if (item is null) return NotFound(new { message = "Published event not found." });

        var existing = await db.Bookings.FirstOrDefaultAsync(b => b.EventItemId == eventId && b.ParticipantId == userId);
        if (existing is not null && existing.Status != BookingStatuses.Cancelled)
            return Conflict(new { message = "You already have an active booking or waitlist entry for this event." });

        var confirmed = await db.Bookings.CountAsync(b => b.EventItemId == eventId && b.Status == BookingStatuses.Confirmed);
        var booking = existing ?? new Booking { EventItemId = eventId, ParticipantId = userId };
        booking.Status = confirmed < item.Capacity ? BookingStatuses.Confirmed : BookingStatuses.Waitlisted;
        booking.BookedAtUtc = DateTime.UtcNow;
        booking.CancelledAtUtc = null;
        if (existing is null) db.Bookings.Add(booking);
        await db.SaveChangesAsync();
        await tx.CommitAsync();
        return Ok(new { message = booking.Status == BookingStatuses.Confirmed
            ? "Booking confirmed." : "Event is full. You have been added to the waitlist.", booking.Status, booking.Id });
    }

    [HttpGet("mine")]
    [Authorize(Roles = "Participant")]
    public async Task<IActionResult> Mine()
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        var rows = await db.Bookings.Include(b => b.EventItem).Include(b => b.Participant)
            .Where(b => b.ParticipantId == userId).OrderByDescending(b => b.BookedAtUtc).ToListAsync();
        return Ok(rows.Select(ToDto));
    }

    [HttpGet("event/{eventId:int}")]
    [Authorize(Roles = "SuperAdmin,EventOrganiser")]
    public async Task<IActionResult> ForEvent(int eventId)
    {
        var item = await db.Events.FindAsync(eventId);
        if (item is null) return NotFound();
        if (!User.IsInRole("SuperAdmin") && item.OrganiserId != User.FindFirstValue(ClaimTypes.NameIdentifier))
            return Forbid();
        var rows = await db.Bookings.Include(b => b.EventItem).Include(b => b.Participant)
            .Where(b => b.EventItemId == eventId).OrderBy(b => b.BookedAtUtc).ToListAsync();
        return Ok(rows.Select(ToDto));
    }

    [HttpPatch("{id:int}/cancel")]
    [Authorize(Roles = "Participant")]
    public async Task<IActionResult> Cancel(int id)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        await using var tx = await db.Database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable);
        var booking = await db.Bookings.Include(b => b.EventItem)
            .FirstOrDefaultAsync(b => b.Id == id && b.ParticipantId == userId);
        if (booking is null) return NotFound();
        if (booking.Status == BookingStatuses.Cancelled) return BadRequest(new { message = "Booking is already cancelled." });

        var wasConfirmed = booking.Status == BookingStatuses.Confirmed;
        booking.Status = BookingStatuses.Cancelled;
        booking.CancelledAtUtc = DateTime.UtcNow;

        if (wasConfirmed && booking.EventItem?.Status == EventStatuses.Published)
        {
            var next = await db.Bookings.Where(b => b.EventItemId == booking.EventItemId &&
                b.Status == BookingStatuses.Waitlisted).OrderBy(b => b.BookedAtUtc).FirstOrDefaultAsync();
            if (next is not null) next.Status = BookingStatuses.Confirmed;
        }
        await db.SaveChangesAsync();
        await tx.CommitAsync();
        return Ok(new { message = "Booking cancelled. If a waitlisted participant was next, their booking has been confirmed." });
    }

    private static BookingDto ToDto(Booking b) => new(
        b.Id, b.EventItemId, b.EventItem?.Title ?? "Event",
        b.EventItem?.Venue ?? "", b.EventItem?.StartAtUtc ?? DateTime.MinValue,
        b.Status, b.BookedAtUtc, b.Participant?.FullName ?? "",
        b.Participant?.Email ?? "");
}
