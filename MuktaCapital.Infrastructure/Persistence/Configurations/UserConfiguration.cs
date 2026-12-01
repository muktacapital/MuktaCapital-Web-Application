using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using MuktaCapital.Domain.Constants;
using MuktaCapital.Domain.Entities;

namespace MuktaCapital.Infrastructure.Persistence.Configurations
{
    public class UserConfiguration : IEntityTypeConfiguration<tblUser>
    {
        public void Configure(EntityTypeBuilder<tblUser> builder)
        {
            builder.ToTable("tblUser");

            builder.HasKey(u => u.Id);
            builder.Property(u => u.Email).HasMaxLength(256).IsRequired();
            builder.HasIndex(u => u.Email).IsUnique();
            builder.Property(u => u.FullName).HasMaxLength(200).IsRequired();
            builder.Property(u => u.PasswordHash).HasMaxLength(500).IsRequired();
            builder.Property(u => u.RoleId).HasDefaultValue(RoleIds.Viewer);
            builder.HasIndex(u => u.RoleId);
            builder.HasOne(u => u.Role).WithMany(r => r.Users)
                   .HasForeignKey(u => u.RoleId).OnDelete(DeleteBehavior.Restrict);
        }
    }
}
