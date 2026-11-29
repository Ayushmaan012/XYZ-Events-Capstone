using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using XYZEvents.Api.Data;
using XYZEvents.Api.DTOs;
using XYZEvents.Api.Models;

namespace XYZEvents.Api.Controllers;

[ApiController]
[Route("api/reports")]
[Authorize(Roles = "SuperAdmin,EventOrganiser")]
public class ReportsController(AppDbContext db, UserManager<AppUser> users) : ControllerBase
{
    [HttpGet("dashboard")]
    public async Task<IActionResult> Dashboard()
    {
        var totalEvents = await db.Events.CountAsync();
        var published = await db.Events.CountAsync(e => e.Status == EventStatuses.Published);
        var totalBookings = await db.Bookings.CountAsync();
        var confirmed = await db.Bookings.CountAsync(b => b.Status == BookingStatuses.Confirmed);
        var participants = await users.GetUsersInRoleAsync("Participant");
        var organisers = await users.GetUsersInRoleAsync("EventOrganiser");
        return Ok(new DashboardDto(totalEvents, published, totalBookings, confirmed,
            participants.Count, organisers.Count));
    }

    [HttpGet("events")]
    public async Task<IActionResult> EventReport()
    {
        var query = db.Events.AsQueryable();
        if (!User.IsInRole("SuperAdmin"))
        {
            var id = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)!.Value;
            query = query.Where(e => e.OrganiserId == id);
        }
        var events = await query.OrderByDescending(e => e.StartAtUtc).ToListAsync();
        var ids = events.Select(e => e.Id).ToArray();
        var bookings = await db.Bookings.Where(b => ids.Contains(b.EventItemId))
            .GroupBy(b => new { b.EventItemId, b.Status })
            .Select(g => new { g.Key.EventItemId, g.Key.Status, Count = g.Count() }).ToListAsync();
        return Ok(events.Select(e => new EventReportDto(e.Id, e.Title, e.Status, e.Capacity,
            bookings.Where(b => b.EventItemId == e.Id && b.Status == BookingStatuses.Confirmed).Sum(b => b.Count),
            bookings.Where(b => b.EventItemId == e.Id && b.Status == BookingStatuses.Waitlisted).Sum(b => b.Count),
            bookings.Where(b => b.EventItemId == e.Id && b.Status == BookingStatuses.Cancelled).Sum(b => b.Count))));
    }
}
