
using Microsoft.Extensions.Configuration;
using MuktaCapital.Application.Interfaces;
using MuktaCapital.Application.Interfaces.IUnitOfWork;
using MuktaCapital.Application.Interfaces.PasswordHasher;
using System.Linq.Expressions;
using System.Security.Cryptography;

namespace MuktaCapital.Tests.UnitTests.Helpers
{
    /// <summary>
    /// In-memory IRepository. Predicates are really executed, so tests behave like the DB would.
    /// Entities are kept by reference (like EF change tracking), so edits show up in Items directly.
    /// </summary>
    public class FakeRepository<T> : IRepository<T> where T : class
    {
        public List<T> Items { get; } = new();

        public Task<T?> GetByIdAsync(Guid id, CancellationToken ct = default)
        {
            var idProperty = typeof(T).GetProperty("Id")
                ?? throw new InvalidOperationException($"{typeof(T).Name} has no Id property.");

            var found = Items.FirstOrDefault(x => (Guid)idProperty.GetValue(x)! == id);
            return Task.FromResult(found);
        }

        public Task<T?> FirstOrDefaultAsync(Expression<Func<T, bool>> predicate, CancellationToken ct = default) =>
            Task.FromResult(Items.FirstOrDefault(predicate.Compile()));

        public Task<List<T>> ListAsync(Expression<Func<T, bool>>? predicate = null, CancellationToken ct = default)
        {
            var result = predicate is null
                ? Items.ToList()
                : Items.Where(predicate.Compile()).ToList();

            return Task.FromResult(result);
        }

        public Task<bool> AnyAsync(Expression<Func<T, bool>> predicate, CancellationToken ct = default) =>
            Task.FromResult(Items.Any(predicate.Compile()));

        public Task AddAsync(T entity, CancellationToken ct = default)
        {
            Items.Add(entity);
            return Task.CompletedTask;
        }

        public void Update(T entity) { }

        public void Remove(T entity) => Items.Remove(entity);
    }

    public class FakeUnitOfWork : IUnitOfWork
    {
        public int SaveChangesCount { get; private set; }

        public Task<int> SaveChangesAsync(CancellationToken ct = default)
        {
            SaveChangesCount++;
            return Task.FromResult(0);
        }
    }

    /// <summary>Fast hasher for AuthService tests (the real PBKDF2 hasher has its own tests).</summary>
    public class FakePasswordHasher : IPasswordHasher
    {
        private const string Prefix = "hashed::";

        public string Hash(string password) => Prefix + password;

        public bool Verify(string password, string hash) => hash == Prefix + password;
    }

    public static class TestConfig
    {
        public static IConfiguration FromDictionary(Dictionary<string, string?> values) =>
            new ConfigurationBuilder().AddInMemoryCollection(values).Build();

        public static string RandomBase64Key(int sizeInBytes = 32) =>
            Convert.ToBase64String(RandomNumberGenerator.GetBytes(sizeInBytes));
    }

}
