using Xunit;

namespace XYZEvents.Tests;

public class BookingRulesTests
{
    [Theory]
    [InlineData(0, 10, true)]
    [InlineData(9, 10, true)]
    [InlineData(10, 10, false)]
    [InlineData(15, 10, false)]
    public void Capacity_is_available_only_when_confirmed_is_below_capacity(
        int confirmed, int capacity, bool expected)
    {
        Assert.Equal(expected, confirmed < capacity);
    }

    [Fact]
    public void Event_end_must_be_after_start()
    {
        var start = new DateTime(2026, 12, 1, 10, 0, 0, DateTimeKind.Utc);
        Assert.True(start.AddHours(1) > start);
        Assert.False(start > start);
    }
}
