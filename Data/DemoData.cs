using Microsoft.EntityFrameworkCore;

namespace Marketplace.Data;

internal static class DemoData
{
    // Only called in Development when Demo:Enabled is set. Never populate an existing shop.
    public static async Task SeedAsync(AppDbContext db)
    {
        if (await db.Users.AnyAsync()) return;

        var seller = Account("Studio", UserRole.Seller);
        var buyer = Account("Alex", UserRole.Buyer);
        db.Users.AddRange(seller, buyer);

        var now = DateTime.UtcNow;
        var catalog = new (string Name, decimal Price, ProductCategory Category, string Description)[]
        {
            ("Orbit Headphones", 129, ProductCategory.Electronics, "Wireless over-ear headphones with soft cushions and a foldable headband."),
            ("Pace Sneakers", 84.50m, ProductCategory.Clothing, "Lightweight everyday shoes with breathable mesh and a flexible sole."),
            ("Field Watch", 95, ProductCategory.Accessories, "A minimal dial and a comfortable woven strap for everyday wear."),
            ("Studio Lamp", 46, ProductCategory.Home, "An adjustable desk light with a warm glow for evening reading."),
            ("Daypack Backpack", 64, ProductCategory.Accessories, "A compact city pack with a padded laptop sleeve and two side pockets."),
            ("Pocket Speaker", 39, ProductCategory.Electronics, "Portable wireless audio with a fabric finish and simple controls."),
            ("Morning Coffee", 16.50m, ProductCategory.Other, "Medium roast whole beans with notes of cocoa and almond. 250 g."),
            ("Travel Beauty Bag", 24, ProductCategory.Beauty, "A washable zip pouch with space for brushes, bottles and daily essentials.")
        };

        string[] comments =
        [
            "Comfortable even after a full afternoon at my desk.",
            "Very light. I would go up half a size for a wider fit.",
            "The dial is easy to read and the strap feels great."
        ];
        for (var i = 0; i < catalog.Length; i++)
        {
            var item = catalog[i];
            var product = new Products
            {
                Author = seller,
                Name = item.Name,
                Price = item.Price,
                Category = item.Category,
                Description = item.Description,
                CreatedAtUtc = now.AddMinutes(-i - 1)
            };
            if (i < comments.Length)
            {
                product.Reviews.Add(new Review { Author = buyer, Rating = i == 1 ? 4 : 5, Text = comments[i] });
            }
            db.Products.Add(product);
        }
        await db.SaveChangesAsync();
    }

    private static User Account(string name, UserRole role) => new()
    {
        UserName = name,
        Role = role,
        Email = $"{role.ToString().ToLowerInvariant()}@markket.test",
        PasswordHash = BCrypt.Net.BCrypt.HashPassword("MarkketDemo!")
    };
}
