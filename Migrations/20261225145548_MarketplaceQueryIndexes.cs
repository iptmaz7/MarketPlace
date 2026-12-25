using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Markket.Migrations
{
    /// <inheritdoc />
    public partial class MarketplaceQueryIndexes : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // EF does not represent PostgreSQL expression indexes in the model.
            migrationBuilder.Sql("""
                CREATE UNIQUE INDEX "UX_Users_Email_Lower" ON "Users" (lower("Email"));
                CREATE UNIQUE INDEX "UX_Users_UserName_Lower" ON "Users" (lower("UserName"));
                """);

            migrationBuilder.DropIndex(
                name: "IX_Orders_UserId",
                table: "Orders");

            migrationBuilder.CreateIndex(
                name: "IX_Reviews_ProductId_CreatedAtUtc_Id",
                table: "Reviews",
                columns: new[] { "ProductId", "CreatedAtUtc", "Id" },
                descending: new[] { false, true, false });

            migrationBuilder.CreateIndex(
                name: "IX_Products_CreatedAtUtc_Id",
                table: "Products",
                columns: new[] { "CreatedAtUtc", "Id" },
                descending: new[] { true, false });

            migrationBuilder.CreateIndex(
                name: "IX_Orders_UserId_CreatedAtUtc_Id",
                table: "Orders",
                columns: new[] { "UserId", "CreatedAtUtc", "Id" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(name: "UX_Users_Email_Lower", table: "Users");
            migrationBuilder.DropIndex(name: "UX_Users_UserName_Lower", table: "Users");
            migrationBuilder.DropIndex(
                name: "IX_Reviews_ProductId_CreatedAtUtc_Id",
                table: "Reviews");

            migrationBuilder.DropIndex(
                name: "IX_Products_CreatedAtUtc_Id",
                table: "Products");

            migrationBuilder.DropIndex(
                name: "IX_Orders_UserId_CreatedAtUtc_Id",
                table: "Orders");

            migrationBuilder.CreateIndex(
                name: "IX_Orders_UserId",
                table: "Orders",
                column: "UserId");
        }
    }
}
