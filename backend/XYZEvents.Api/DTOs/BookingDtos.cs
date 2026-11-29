namespace XYZEvents.Api.DTOs;

public record BookingDto(
    int Id, int EventItemId, string EventTitle, string Venue, DateTime StartAtUtc,
    string Status, DateTime BookedAtUtc, string ParticipantName, string ParticipantEmail);
public record DashboardDto(int TotalEvents, int PublishedEvents, int TotalBookings, int ConfirmedBookings, int Participants, int Organisers);
public record EventReportDto(int EventId, string Title, string Status, int Capacity, int Confirmed, int Waitlisted, int Cancelled);
