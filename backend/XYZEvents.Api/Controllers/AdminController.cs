using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using XYZEvents.Api.DTOs;
using XYZEvents.Api.Models;

namespace XYZEvents.Api.Controllers;

[ApiController]
[Route("api/admin")]
[Authorize(Roles = "SuperAdmin")]
public class AdminController(UserManager<AppUser> userManager) : ControllerBase
{
    [HttpGet("users")]
    public async Task<IActionResult> Users()
    {
        var users = await userManager.Users.OrderByDescending(u => u.CreatedAtUtc).ToListAsync();
        var result = new List<UserDto>();
        foreach (var user in users)
            result.Add(new UserDto(user.Id, user.FullName, user.Email ?? "",
                (await userManager.GetRolesAsync(user)).ToArray(), user.IsActive, user.CreatedAtUtc));
        return Ok(result);
    }

    [HttpPatch("users/{id}/role")]
    public async Task<IActionResult> UpdateRole(string id, UpdateRoleRequest request)
    {
        var allowed = new[] { "SuperAdmin", "EventOrganiser", "Participant" };
        if (!allowed.Contains(request.Role)) return BadRequest(new { message = "Invalid role." });
        var user = await userManager.FindByIdAsync(id);
        if (user is null) return NotFound();
        var oldRoles = await userManager.GetRolesAsync(user);
        if (oldRoles.Contains("SuperAdmin") && request.Role != "SuperAdmin" &&
            await userManager.Users.CountAsync() > 0)
        {
            var admins = await userManager.GetUsersInRoleAsync("SuperAdmin");
            if (admins.Count <= 1) return BadRequest(new { message = "At least one Super Admin must remain." });
        }
        var remove = await userManager.RemoveFromRolesAsync(user, oldRoles);
        if (!remove.Succeeded) return BadRequest(new { message = "Could not update existing roles." });
        var add = await userManager.AddToRoleAsync(user, request.Role);
        if (!add.Succeeded) return BadRequest(new { message = string.Join(" ", add.Errors.Select(e => e.Description)) });
        return Ok(new { message = $"Role updated to {request.Role}." });
    }

    [HttpPatch("users/{id}/active")]
    public async Task<IActionResult> ToggleActive(string id)
    {
        var user = await userManager.FindByIdAsync(id);
        if (user is null) return NotFound();
        if (user.Id == User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value)
            return BadRequest(new { message = "You cannot deactivate your own account." });
        user.IsActive = !user.IsActive;
        await userManager.UpdateAsync(user);
        return Ok(new { user.IsActive, message = user.IsActive ? "User activated." : "User deactivated." });
    }
}
