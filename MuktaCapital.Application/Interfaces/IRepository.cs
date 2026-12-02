using System.Linq.Expressions;

namespace MuktaCapital.Application.Interfaces
{

    /// <summary>
    /// Author: Raviraj Bhosale Date: 2026-11-18
    /// Defines a generic repository interface that provides
    /// common data access operations for entities.
    /// Supports retrieving, querying, adding, updating,
    /// and removing entities from the data store.
    /// </summary>
    /// <typeparam name="T">The entity type managed by the repository. Must be a reference type.</typeparam>
    public interface IRepository<T> where T : class
    {
        /// <summary>
        /// Retrieves an entity by its unique identifier.
        /// </summary>
        /// <param name="id">The unique identifier of the entity.</param>
        /// <param name="ct">Cancellation token for the asynchronous operation.</param>
        /// <returns>The matching entity if found; otherwise, null.</returns>
        Task<T?> GetByIdAsync(Guid id, CancellationToken ct = default);

        /// <summary>
        /// Retrieves the first entity that matches the specified condition.
        /// </summary>
        /// <param name="predicate">The condition used to filter entities.</param>
        /// <param name="ct">Cancellation token for the asynchronous operation.</param>
        /// <returns>The first matching entity if found; otherwise, null.</returns>
        Task<T?> FirstOrDefaultAsync(Expression<Func<T, bool>> predicate, CancellationToken ct = default);

        /// <summary>
        /// Retrieves a list of entities matching the specified condition.
        /// If no condition is provided, retrieves all entities.
        /// </summary>
        /// <param name="predicate">Optional condition used to filter entities.</param>
        /// <param name="ct">Cancellation token for the asynchronous operation.</param>
        /// <returns>A list of matching entities.</returns>
        Task<List<T>> ListAsync(Expression<Func<T, bool>>? predicate = null, CancellationToken ct = default);

        /// <summary>
        /// Checks whether any entity exists that matches the specified condition.
        /// </summary>
        /// <param name="predicate">The condition used to check entity existence.</param>
        /// <param name="ct">Cancellation token for the asynchronous operation.</param>
        /// <returns>True if a matching entity exists; otherwise, false.</returns>
        Task<bool> AnyAsync(Expression<Func<T, bool>> predicate, CancellationToken ct = default);

        /// <summary>
        /// Adds a new entity to the repository for insertion into the data store.
        /// </summary>
        /// <param name="entity">The entity to be added.</param>
        /// <param name="ct">Cancellation token for the asynchronous operation.</param>
        /// <returns>A task representing the asynchronous add operation.</returns>
        Task AddAsync(T entity, CancellationToken ct = default);

        /// <summary>
        /// Marks an existing entity as modified for updating in the data store.
        /// </summary>
        /// <param name="entity">The entity to be updated.</param>
        void Update(T entity);

        /// <summary>
        /// Marks an existing entity for removal from the data store.
        /// </summary>
        /// <param name="entity">The entity to be removed.</param>
        void Remove(T entity);
    }

}
