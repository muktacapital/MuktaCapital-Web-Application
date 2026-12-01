using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using MuktaCapital.Domain.Constants;
using MuktaCapital.Domain.Entities;

namespace MuktaCapital.Infrastructure.Persistence.Configurations
{
    public class RoleConfiguration : IEntityTypeConfiguration<tblRole>
    {
        public void Configure(EntityTypeBuilder<tblRole> builder)
        {
            builder.ToTable("tblRole");

            builder.HasKey(r => r.Id);
            builder.Property(r => r.Id).ValueGeneratedNever();
            builder.Property(r => r.Name).HasMaxLength(50).IsRequired();
            builder.Property(r => r.Description).HasMaxLength(200);
            builder.HasIndex(r => r.Name).IsUnique();
            builder.HasData(
                new tblRole { Id = RoleIds.Admin, Name = RoleNames.Admin, Description = "Full access" },
                new tblRole { Id = RoleIds.Trader, Name = RoleNames.Trader, Description = "Can create strategies and place orders" },
                new tblRole { Id = RoleIds.Viewer, Name = RoleNames.Viewer, Description = "Read-only access" });
        }
    }
}
