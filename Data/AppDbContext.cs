using Microsoft.EntityFrameworkCore;
using Marketplace.Entities;

namespace Marketplace.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options)
        : base(options)
    {
    }

    public DbSet<User> Users => Set<User>();
    public DbSet<Products> Products => Set<Products>();
    public DbSet<OrderEntity> Orders => Set<OrderEntity>();
    public DbSet<Review> Reviews => Set<Review>();
    public DbSet<Cart> Carts => Set<Cart>();
    public DbSet<CartItem> CartItems => Set<CartItem>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<User>(entity =>
        {
            entity.Property(user => user.UserName).HasMaxLength(50);
            entity.Property(user => user.Email).HasMaxLength(320);
            entity.Property(user => user.GoogleSubject).HasMaxLength(255);
            entity.Property(user => user.PasswordHash).HasMaxLength(255);
            entity.HasIndex(user => user.Email).IsUnique();
            entity.HasIndex(user => user.UserName).IsUnique();
        });

        modelBuilder.Entity<Products>(entity =>
        {
            entity.Property(product => product.Name).HasMaxLength(150);
            entity.Property(product => product.Description).HasMaxLength(3000);
            entity.Property(product => product.ImageUrl).HasMaxLength(2048).IsConcurrencyToken();
            entity.Property(product => product.Price).HasPrecision(18, 2);
            entity.HasIndex(product => product.Category);
            entity.HasIndex(product => new { product.CreatedAtUtc, product.Id }).IsDescending(true, false);
            entity.ToTable(table => table.HasCheckConstraint(
                "CK_Products_Price_Positive", "\"Price\" > 0"));

            entity.HasOne(product => product.Author)
                .WithMany(user => user.Products)
                .HasForeignKey(product => product.AuthorId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<Review>(entity =>
        {
            entity.Property(review => review.Text).HasMaxLength(2000);
            entity.HasIndex(r => new { r.ProductId, r.CreatedAtUtc, r.Id }).IsDescending(false, true, false);
            entity.HasIndex(review => new
            {
                review.ProductId,
                review.AuthorId
            })
                .IsUnique();
            entity.ToTable(table =>
            {
                table.HasCheckConstraint(
                    "CK_Reviews_Rating",
                    "\"Rating\" >= 1 AND \"Rating\" <= 5");
                table.HasCheckConstraint(
                    "CK_Reviews_Text_NotEmpty",
                    "length(trim(\"Text\")) > 0");
            });

            entity.HasOne(review => review.Product)
                .WithMany(product => product.Reviews)
                .HasForeignKey(review => review.ProductId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(review => review.Author)
                .WithMany(user => user.Reviews)
                .HasForeignKey(review => review.AuthorId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<Cart>()
            .HasOne(cart => cart.User)
            .WithOne(user => user.Cart)
            .HasForeignKey<Cart>(cart => cart.UserId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<Cart>()
            .HasIndex(cart => cart.UserId)
            .IsUnique();

        modelBuilder.Entity<Cart>()
            .HasMany(cart => cart.Items)
            .WithOne(item => item.Cart)
            .HasForeignKey(item => item.CartId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<CartItem>()
            .HasIndex(item => new { item.CartId, item.ProductId })
            .IsUnique();

        modelBuilder.Entity<CartItem>()
            .HasOne(item => item.Product)
            .WithMany()
            .HasForeignKey(item => item.ProductId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<CartItem>()
            .ToTable(table =>
            {
                table.HasCheckConstraint(
                    "CK_CartItems_Quantity_Positive",
                    "\"Quantity\" > 0");
            });

        modelBuilder.Entity<OrderEntity>(entity =>
        {
            entity.Property(order => order.Status).HasMaxLength(30);
            entity.HasIndex(o => new { o.UserId, o.CreatedAtUtc, o.Id });
            entity.Property(order => order.TotalAmount).HasPrecision(18, 2);
            entity.HasOne(order => order.User)
                .WithMany(user => user.Orders)
                .HasForeignKey(order => order.UserId)
                .OnDelete(DeleteBehavior.Restrict);
            entity.ToTable(table => table.HasCheckConstraint(
                "CK_Orders_TotalAmount_NonNegative",
                "\"TotalAmount\" >= 0"));
        });

        modelBuilder.Entity<OrderItemEntity>(entity =>
        {
            entity.Property(item => item.ProductName).HasMaxLength(150);
            entity.Property(item => item.UnitPrice).HasPrecision(18, 2);
            entity.ToTable(table =>
            {
                table.HasCheckConstraint(
                    "CK_OrderItems_Quantity_Positive",
                    "\"Quantity\" > 0");
                table.HasCheckConstraint(
                    "CK_OrderItems_UnitPrice_NonNegative",
                    "\"UnitPrice\" >= 0");
            });
        });
    }
}