using System;
using System.Collections.Generic;
using System.Text;

namespace MuktaCapital.Application.Interfaces.IUnitOfWork
{
    public interface IUnitOfWork
    {
        Task<int> SaveChangesAsync(CancellationToken ct = default);
    }
}
