using MuktaCapital.Application.Interfaces.IUnitOfWork;
using MuktaCapital.Infrastructure.Persistence;
using System;
using System.Collections.Generic;
using System.Text;

namespace MuktaCapital.Infrastructure.Repositories.UnitOfWork
{
    public class UnitOfWork(MuktaCapitalAppDbContext db) : IUnitOfWork
    {
        public Task<int> SaveChangesAsync(CancellationToken ct = default) =>
            db.SaveChangesAsync(ct);
    }
}
