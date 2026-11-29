namespace XYZEvents.Api.DTOs;

public record EventRequest(
    string Title,
    string Description,
    string Category,
    string Venue,
    DateTime StartAtUtc,
    DateTime EndAtUtc,
    int Capacity);

public record EventDto(
    int Id, string Title, string Description, string Category, string Venue,
    DateTime StartAtUtc, DateTime EndAtUtc, int Capacity, int ConfirmedCount,
    int WaitlistCount, string Status, string OrganiserName);
