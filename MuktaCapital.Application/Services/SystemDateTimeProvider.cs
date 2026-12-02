using MuktaCapital.Application.Common;
using MuktaCapital.Application.Interfaces;

namespace MuktaCapital.Application.Services
{
    public class SystemDateTimeProvider : IDateTimeProvider
    {
        public DateTime UtcNow => DateTime.UtcNow;
        public DateTime IstNow => DateTime.UtcNow.ToIst();
    }
}
