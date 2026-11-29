using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using XYZEvents.Api.Models;

namespace XYZEvents.Api.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options)
    : IdentityDbContext<AppUser>(options)
{
    public DbSet<EventItem> Events => Set<EventItem>();
    public DbSet<Booking> Bookings => Set<Booking>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);

        builder.Entity<EventItem>(entity =>
        {
            entity.Property(x => x.Title).HasMaxLength(160).IsRequired();
            entity.Property(x => x.Category).HasMaxLength(60).IsRequired();
            entity.Property(x => x.Venue).HasMaxLength(200).IsRequired();
            entity.Property(x => x.Status).HasMaxLength(20).IsRequired();
            entity.HasOne(x => x.Organiser).WithMany().HasForeignKey(x => x.OrganiserId)
                .OnDelete(DeleteBehavior.Restrict);
            entity.HasIndex(x => new { x.Status, x.StartAtUtc });
        });

        builder.Entity<Booking>(entity =>
        {
            entity.Property(x => x.Status).HasMaxLength(20).IsRequired();
            entity.HasOne(x => x.EventItem).WithMany().HasForeignKey(x => x.EventItemId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(x => x.Participant).WithMany().HasForeignKey(x => x.ParticipantId)
                .OnDelete(DeleteBehavior.Restrict);
            entity.HasIndex(x => new { x.EventItemId, x.ParticipantId }).IsUnique();
            entity.HasIndex(x => new { x.EventItemId, x.Status, x.BookedAtUtc });
        });
    }
}
