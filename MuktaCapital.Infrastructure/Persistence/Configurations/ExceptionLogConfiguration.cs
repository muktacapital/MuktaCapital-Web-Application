using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using MuktaCapital.Domain.Entities;
using System;
using System.Collections.Generic;
using System.Text;

namespace MuktaCapital.Infrastructure.Persistence.Configurations
{
    public class ExceptionLogConfiguration : IEntityTypeConfiguration<tblExceptionLog>
    {
        public void Configure(EntityTypeBuilder<tblExceptionLog> builder)
        {
            builder.ToTable("tblExceptionHandling");

            builder.HasKey(e => e.Id);

            builder.Property(e => e.CorrelationId).HasMaxLength(100);
            builder.Property(e => e.ExceptionType).HasMaxLength(300).IsRequired();
            builder.Property(e => e.Message).HasMaxLength(4000).IsRequired();
            builder.Property(e => e.StackTrace);          // nvarchar(max)
            builder.Property(e => e.InnerExceptions);     // nvarchar(max)
            builder.Property(e => e.Source).HasMaxLength(300);

            builder.Property(e => e.HttpMethod).HasMaxLength(10);
            builder.Property(e => e.RequestPath).HasMaxLength(500);
            builder.Property(e => e.QueryString).HasMaxLength(2000);

            builder.Property(e => e.UserId).HasMaxLength(100);
            builder.Property(e => e.IpAddress).HasMaxLength(64);
            builder.Property(e => e.UserAgent).HasMaxLength(500);
            builder.Property(e => e.MachineName).HasMaxLength(100);
            builder.Property(e => e.Environment).HasMaxLength(50);

            builder.HasIndex(e => e.CreatedAtUtc);
            builder.HasIndex(e => e.CorrelationId);
        }
    }
}
