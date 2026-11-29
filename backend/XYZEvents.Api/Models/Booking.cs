namespace XYZEvents.Api.Models;

public class Booking
{
    public int Id { get; set; }
    public int EventItemId { get; set; }
    public EventItem? EventItem { get; set; }
    public string ParticipantId { get; set; } = string.Empty;
    public AppUser? Participant { get; set; }
    public string Status { get; set; } = BookingStatuses.Confirmed;
    public DateTime BookedAtUtc { get; set; } = DateTime.UtcNow;
    public DateTime? CancelledAtUtc { get; set; }
}

public static class BookingStatuses
{
    public const string Confirmed = "Confirmed";
    public const string Waitlisted = "Waitlisted";
    public const string Cancelled = "Cancelled";
}
