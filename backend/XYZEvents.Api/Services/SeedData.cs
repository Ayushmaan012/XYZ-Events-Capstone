using Microsoft.AspNetCore.Identity;
using XYZEvents.Api.Models;

namespace XYZEvents.Api.Services;

public static class SeedData
{
    public static async Task InitializeAsync(IServiceProvider services, IConfiguration configuration)
    {
        var roles = new[] { "SuperAdmin", "EventOrganiser", "Participant" };
        var roleManager = services.GetRequiredService<RoleManager<IdentityRole>>();
        foreach (var role in roles)
            if (!await roleManager.RoleExistsAsync(role))
                await roleManager.CreateAsync(new IdentityRole(role));

        var userManager = services.GetRequiredService<UserManager<AppUser>>();
        var configuredEmail = configuration["SEED_ADMIN_EMAIL"];
        var configuredPassword = configuration["SEED_ADMIN_PASSWORD"];
        if (configuration["ASPNETCORE_ENVIRONMENT"] == "Production" &&
            (string.IsNullOrWhiteSpace(configuredEmail) || string.IsNullOrWhiteSpace(configuredPassword)))
            throw new InvalidOperationException("Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD in production settings.");
        var email = configuredEmail ?? "admin@xyz-events.local";
        var password = configuredPassword ?? "Admin@12345";
        var admin = await userManager.FindByEmailAsync(email);
        if (admin is null)
        {
            admin = new AppUser { UserName = email, Email = email, FullName = "System Administrator", EmailConfirmed = true };
            var result = await userManager.CreateAsync(admin, password);
            if (!result.Succeeded)
                throw new InvalidOperationException("Could not seed Super Admin: " +
                    string.Join("; ", result.Errors.Select(x => x.Description)));
        }
        if (!await userManager.IsInRoleAsync(admin, "SuperAdmin"))
            await userManager.AddToRoleAsync(admin, "SuperAdmin");
    }
}
