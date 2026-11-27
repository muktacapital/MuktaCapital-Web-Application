using MuktaCapital.Application.Interfaces;
using MuktaCapital.Application.Interfaces.IUnitOfWork;
using MuktaCapital.Domain.Entities;

namespace MuktaCapital.Application.Services
{
    public class ExceptionLogService( IRepository<tblExceptionLog> logs, IUnitOfWork uow) : IExceptionLogService
    {
        public async Task LogAsync(tblExceptionLog log, CancellationToken ct = default)
        {
            await logs.AddAsync(log, ct);
            await uow.SaveChangesAsync(ct);
        }
    }
}
