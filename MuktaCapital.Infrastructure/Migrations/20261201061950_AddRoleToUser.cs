using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace MuktaCapital.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddRoleToUser : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "RoleId",
                table: "tblUser",
                type: "uniqueidentifier",
                nullable: false,
                defaultValue: new Guid("9d2f6a1e-3c4b-4f8a-8b1d-5e7a2c9f0a03"));

            migrationBuilder.CreateTable(
                name: "tblRole",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Name = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    Description = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: true),
                    IsActive = table.Column<bool>(type: "bit", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tblRole", x => x.Id);
                });

            migrationBuilder.InsertData(
                table: "tblRole",
                columns: new[] { "Id", "Description", "IsActive", "Name" },
                values: new object[,]
                {
                    { new Guid("9d2f6a1e-3c4b-4f8a-8b1d-5e7a2c9f0a01"), "Full access", true, "Admin" },
                    { new Guid("9d2f6a1e-3c4b-4f8a-8b1d-5e7a2c9f0a02"), "Can create strategies and place orders", true, "Trader" },
                    { new Guid("9d2f6a1e-3c4b-4f8a-8b1d-5e7a2c9f0a03"), "Read-only access", true, "Viewer" }
                });

            migrationBuilder.CreateIndex(
                name: "IX_tblUser_RoleId",
                table: "tblUser",
                column: "RoleId");

            migrationBuilder.CreateIndex(
                name: "IX_tblRole_Name",
                table: "tblRole",
                column: "Name",
                unique: true);

            migrationBuilder.AddForeignKey(
                name: "FK_tblUser_tblRole_RoleId",
                table: "tblUser",
                column: "RoleId",
                principalTable: "tblRole",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_tblUser_tblRole_RoleId",
                table: "tblUser");

            migrationBuilder.DropTable(
                name: "tblRole");

            migrationBuilder.DropIndex(
                name: "IX_tblUser_RoleId",
                table: "tblUser");

            migrationBuilder.DropColumn(
                name: "RoleId",
                table: "tblUser");
        }
    }
}
