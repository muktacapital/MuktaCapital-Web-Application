using Microsoft.EntityFrameworkCore;
using MuktaCapital.Application.Interfaces;
using MuktaCapital.Infrastructure.Persistence;
using System;
using System.Collections.Generic;
using System.Linq.Expressions;
using System.Text;

namespace MuktaCapital.Infrastructure.Repositories
{
    public class Repository<T>(MuktaCapitalAppDbContext db) : IRepository<T> where T : class
    {
        private readonly DbSet<T> _set = db.Set<T>();

        public async Task<T?> GetByIdAsync(Guid id, CancellationToken ct = default) =>
            await _set.FindAsync([id], ct);

        public Task<T?> FirstOrDefaultAsync(Expression<Func<T, bool>> predicate, CancellationToken ct = default) =>
            _set.FirstOrDefaultAsync(predicate, ct);

        public Task<List<T>> ListAsync(Expression<Func<T, bool>>? predicate = null, CancellationToken ct = default) =>
            predicate is null ? _set.ToListAsync(ct) : _set.Where(predicate).ToListAsync(ct);

        public Task<bool> AnyAsync(Expression<Func<T, bool>> predicate, CancellationToken ct = default) =>
            _set.AnyAsync(predicate, ct);

        public async Task AddAsync(T entity, CancellationToken ct = default) =>
            await _set.AddAsync(entity, ct);

        public void Update(T entity) => _set.Update(entity);

        public void Remove(T entity) => _set.Remove(entity);
    }
}
