

namespace MuktaCapital.Application.Interfaces
{
    public interface IDateTimeProvider
    {
        DateTime UtcNow { get; }
        DateTime IstNow { get; }
    }
}
