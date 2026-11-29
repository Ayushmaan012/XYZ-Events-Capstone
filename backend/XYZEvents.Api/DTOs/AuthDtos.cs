namespace XYZEvents.Api.DTOs;

public record RegisterRequest(string FullName, string Email, string Password);
public record LoginRequest(string Email, string Password);
public record AuthResponse(string Token, string Email, string FullName, string[] Roles);
public record UserDto(string Id, string FullName, string Email, string[] Roles, bool IsActive, DateTime CreatedAtUtc);
public record UpdateRoleRequest(string Role);
