using MuktaCapital.Domain.Entities;

namespace MuktaCapital.Infrastructure.Repositories
{
    public interface IUserRepository
    {
        Task<tblUser?> GetByEmailAsync(string email, CancellationToken ct = default);
        Task AddAsync(tblUser user, CancellationToken ct = default);
    }
}
