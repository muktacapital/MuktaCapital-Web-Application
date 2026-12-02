using Microsoft.EntityFrameworkCore;
using MuktaCapital.Application.Interfaces;
using MuktaCapital.Infrastructure.Persistence;
using System.Linq.Expressions;

namespace MuktaCapital.Infrastructure.Repositories
{
    /// <summary>
    /// Author: Raviraj Bhosale Date: 2026-11-18
    /// Provides a generic repository implementation using Entity Framework Core.
    /// Handles common database operations such as retrieving, filtering,
    /// adding, updating, and removing entities.
    /// </summary>
    /// <typeparam name="T">The entity type managed by the repository. Must be a reference type.</typeparam>
    public class Repository<T>(MuktaCapitalAppDbContext db) : IRepository<T> where T : class
    {
        private readonly DbSet<T> _set = db.Set<T>();

        /// <summary>
        /// Retrieves an entity from the database using its unique identifier.
        /// </summary>
        /// <param name="id">The unique identifier of the entity.</param>
        /// <param name="ct">Cancellation token for the asynchronous operation.</param>
        /// <returns>The matching entity if found; otherwise, null.</returns>
        public async Task<T?> GetByIdAsync(Guid id, CancellationToken ct = default) =>
            await _set.FindAsync([id], ct);

        /// <summary>
        /// Retrieves the first entity that matches the specified condition.
        /// </summary>
        /// <param name="predicate">The expression used to filter entities.</param>
        /// <param name="ct">Cancellation token for the asynchronous operation.</param>
        /// <returns>The first matching entity if found; otherwise, null.</returns>
        public Task<T?> FirstOrDefaultAsync(Expression<Func<T, bool>> predicate, CancellationToken ct = default) =>
            _set.FirstOrDefaultAsync(predicate, ct);

        /// <summary>
        /// Retrieves a list of entities from the database.
        /// Applies the specified filter condition when provided;
        /// otherwise, returns all entities.
        /// </summary>
        /// <param name="predicate">Optional expression used to filter entities.</param>
        /// <param name="ct">Cancellation token for the asynchronous operation.</param>
        /// <returns>A list of matching entities.</returns>
        public Task<List<T>> ListAsync(Expression<Func<T, bool>>? predicate = null, CancellationToken ct = default) =>
            predicate is null ? _set.ToListAsync(ct) : _set.Where(predicate).ToListAsync(ct);

        /// <summary>
        /// Checks whether any entity exists in the database
        /// that matches the specified condition.
        /// </summary>
        /// <param name="predicate">The expression used to check entity existence.</param>
        /// <param name="ct">Cancellation token for the asynchronous operation.</param>
        /// <returns>True if a matching entity exists; otherwise, false.</returns>
        public Task<bool> AnyAsync(Expression<Func<T, bool>> predicate, CancellationToken ct = default) =>
            _set.AnyAsync(predicate, ct);

        /// <summary>
        /// Adds a new entity to the DbContext for insertion into the database.
        /// </summary>
        /// <param name="entity">The entity to be added.</param>
        /// <param name="ct">Cancellation token for the asynchronous operation.</param>
        /// <returns>A task representing the asynchronous add operation.</returns>
        public async Task AddAsync(T entity, CancellationToken ct = default) =>
            await _set.AddAsync(entity, ct);

        /// <summary>
        /// Marks the specified entity as modified in the DbContext.
        /// </summary>
        /// <param name="entity">The entity to be updated.</param>
        public void Update(T entity) => _set.Update(entity);

        /// <summary>
        /// Marks the specified entity for deletion from the database.
        /// </summary>
        /// <param name="entity">The entity to be removed.</param>
        public void Remove(T entity) => _set.Remove(entity);
    }
}
