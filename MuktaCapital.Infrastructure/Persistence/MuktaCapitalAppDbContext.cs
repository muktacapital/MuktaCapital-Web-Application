using Microsoft.EntityFrameworkCore;
using MuktaCapital.Domain.Entities;

namespace MuktaCapital.Infrastructure.Persistence
{
    public class MuktaCapitalAppDbContext : DbContext
    {
        public MuktaCapitalAppDbContext(DbContextOptions<MuktaCapitalAppDbContext> options)
            : base(options) { }

        public DbSet<tblUser> Users => Set<tblUser>();
        public DbSet<tblRole> Roles => Set<tblRole>();
        public DbSet<tblRefreshToken> RefreshTokens => Set<tblRefreshToken>();
        public DbSet<tblExceptionLog> ExceptionLogs => Set<tblExceptionLog>();

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            modelBuilder.ApplyConfigurationsFromAssembly(typeof(MuktaCapitalAppDbContext).Assembly);
            base.OnModelCreating(modelBuilder);
        }
    }
}
