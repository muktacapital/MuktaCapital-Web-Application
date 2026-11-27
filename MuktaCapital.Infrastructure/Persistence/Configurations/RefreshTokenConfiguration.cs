using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using MuktaCapital.Domain.Entities;
using System;
using System.Collections.Generic;
using System.Text;

namespace MuktaCapital.Infrastructure.Persistence.Configurations
{
    public class RefreshTokenConfiguration : IEntityTypeConfiguration<tblRefreshToken>
    {
        public void Configure(EntityTypeBuilder<tblRefreshToken> builder)
        {
            builder.ToTable("tblRefreshToken");

            builder.HasKey(t => t.Id);
            builder.Property(t => t.TokenHash).HasMaxLength(200).IsRequired();
            builder.Property(t => t.ReplacedByTokenHash).HasMaxLength(200);

            builder.HasIndex(t => t.TokenHash).IsUnique();
            builder.HasIndex(t => t.UserId);
            builder.HasOne<tblUser>()
                   .WithMany()
                   .HasForeignKey(t => t.UserId)
                   .OnDelete(DeleteBehavior.Cascade);
        }
    }
}
