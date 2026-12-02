using Microsoft.EntityFrameworkCore;
using MuktaCapital.Domain.Entities;

namespace MuktaCapital.Infrastructure.Persistence
{
    /// <summary>
    /// Author: Raviraj Bhosale Date: 2026-11-14
    /// Represents the application's Entity Framework Core database context.
    /// Manages database entities and provides access to user, role,
    /// refresh token, and exception log tables.
    /// Configures entity relationships and database mappings.
    /// </summary>
    public class MuktaCapitalAppDbContext : DbContext
    {
        /// <summary>
        /// Initializes a new instance of the application database context
        /// using the specified database configuration options.
        /// </summary>
        /// <param name="options">The database context configuration options.</param>
        public MuktaCapitalAppDbContext(DbContextOptions<MuktaCapitalAppDbContext> options)
            : base(options) { }

        public DbSet<tblUser> Users => Set<tblUser>();
        public DbSet<tblRole> Roles => Set<tblRole>();
        public DbSet<tblRefreshToken> RefreshTokens => Set<tblRefreshToken>();
        public DbSet<tblExceptionLog> ExceptionLogs => Set<tblExceptionLog>();

        /// <summary>
        /// Configures entity relationships, constraints, indexes,
        /// and database mappings using entity configuration classes
        /// available in the current assembly.
        /// </summary>
        /// <param name="modelBuilder">The model builder used to configure entity models.</param>
        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            modelBuilder.ApplyConfigurationsFromAssembly(typeof(MuktaCapitalAppDbContext).Assembly);
            base.OnModelCreating(modelBuilder);
        }
    }
}
