using Marketplace.Data;
using Marketplace.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Marketplace;

[ApiController]
[Route("api/reviews")]
public class ReviewsController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public Task<PageResponse<ReviewResponse>> GetReviews([FromQuery] ReviewSearchRequest request, CancellationToken ct) =>
        ListAsync(request.ProductId, request, ct);

    [HttpGet("/api/products/{productId:guid}/reviews")]
    public async Task<ActionResult<PageResponse<ReviewResponse>>> GetProductReviews(
        Guid productId, [FromQuery] ReviewSearchRequest request, CancellationToken ct)
    {
        if (!await db.Products.AnyAsync(p => p.Id == productId, ct))
            return Problem(statusCode: 404, title: "Товар не найден.");

        return await ListAsync(productId, request, ct);
    }

    private Task<PageResponse<ReviewResponse>> ListAsync(Guid? productId, ReviewSearchRequest request, CancellationToken ct)
    {
        var query = db.Reviews.AsNoTracking();
        if (productId.HasValue) query = query.Where(r => r.ProductId == productId.Value);
        if (request.Rating.HasValue) query = query.Where(r => r.Rating == request.Rating.Value);

        return query.OrderByDescending(r => r.CreatedAtUtc).ThenBy(r => r.Id)
            .Select(r => ReviewResponse.From(r)).ToPageAsync(request, ct);
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<ReviewResponse>> GetReview(Guid id, CancellationToken ct)
    {
        var review = await db.Reviews.AsNoTracking().SingleOrDefaultAsync(r => r.Id == id, ct);
        return review is null ? Problem(statusCode: 404, title: "Отзыв не найден.") : ReviewResponse.From(review);
    }

    [Authorize]
    [HttpPost]
    public async Task<IActionResult> CreateReview(CreateReviewRequest model, CancellationToken ct)
    {
        if (!User.TryGetUserId(out var userId)) return Unauthorized();
        if (!await db.Products.AnyAsync(p => p.Id == model.ProductId, ct))
            return Problem(statusCode: 404, title: "Товар не найден.");
        if (await db.Reviews.AnyAsync(r => r.ProductId == model.ProductId && r.AuthorId == userId, ct))
            return Problem(statusCode: 409, title: "Вы уже оставили отзыв на этот товар.");

        var review = new Review
        {
            AuthorId = userId,
            ProductId = model.ProductId,
            Rating = model.Rating,
            Text = model.Comment.Trim()
        };
        db.Reviews.Add(review);
        await db.SaveChangesAsync(ct);
        return CreatedAtAction(nameof(GetReview), new { id = review.Id }, ReviewResponse.From(review));
    }

    [Authorize]
    [HttpPut("{id:guid}")]
    public async Task<IActionResult> UpdateReview(Guid id, UpdateReviewRequest model, CancellationToken ct)
    {
        if (!User.TryGetUserId(out var userId)) return Unauthorized();
        var review = await db.Reviews.SingleOrDefaultAsync(r => r.Id == id, ct);
        if (review is null) return Problem(statusCode: 404, title: "Отзыв не найден.");
        if (review.AuthorId != userId) return Forbid();

        review.Rating = model.Rating;
        review.Text = model.Comment.Trim();
        review.UpdatedAtUtc = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);
        return Ok(ReviewResponse.From(review));
    }

    [Authorize]
    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> DeleteReview(Guid id, CancellationToken ct)
    {
        if (!User.TryGetUserId(out var userId)) return Unauthorized();
        var review = await db.Reviews.SingleOrDefaultAsync(r => r.Id == id, ct);
        if (review is null) return Problem(statusCode: 404, title: "Отзыв не найден.");
        if (review.AuthorId != userId) return Forbid();

        db.Reviews.Remove(review);
        await db.SaveChangesAsync(ct);
        return NoContent();
    }

    [HttpGet("/api/products/{productId:guid}/rating")]
    public async Task<IActionResult> GetProductRatingSummary(Guid productId, CancellationToken ct)
    {
        var summary = await db.Products.Where(p => p.Id == productId)
            .Select(p => new
            {
                average = p.Reviews.Average(r => (double?)r.Rating) ?? 0,
                count = p.Reviews.Count
            }).SingleOrDefaultAsync(ct);

        return summary is null ? Problem(statusCode: 404, title: "Товар не найден.") : Ok(summary);
    }
}
