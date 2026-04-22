using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using System.Text;
using Backend.Data;
using Backend.Models;
using System.Security.Claims;
using System.IdentityModel.Tokens.Jwt;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.
builder.Services.AddOpenApi();

// Add DbContext
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlite("Data Source=qanoonplus.db"));

// Configure JWT Authentication
var jwtKey = "QanoonPlusSuperSecretKey2026!VeryLongKeyBecauseWeNeedSecurity"; // Dummy key for local dev
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = false,
            ValidateAudience = false,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey))
        };
    });
builder.Services.AddAuthorization();

var app = builder.Build();

// Create DB and Apply migrations on startup
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    db.Database.EnsureCreated();
    if (!db.Users.Any())
    {
        db.Users.Add(new User { Username = "admin", PasswordHash = "admin", Role = "Admin" });
        db.SaveChanges();
    }
}

// Enable Static Files (wwwroot)
app.UseDefaultFiles();
app.UseStaticFiles();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseHttpsRedirection();

app.UseAuthentication();
app.UseAuthorization();

// --- Auth Endpoints ---
app.MapPost("/api/login", async (AppDbContext db, UserLoginDto loginDto) =>
{
    var user = await db.Users.FirstOrDefaultAsync(u => u.Username == loginDto.Username && u.PasswordHash == loginDto.Password);
    
    if (user == null)
        return Results.Unauthorized();

    // Generate 6-digit 2FA code
    var random = new Random();
    var code = random.Next(100000, 999999).ToString();
    
    user.TwoFactorCode = code;
    user.TwoFactorExpiry = DateTime.UtcNow.AddMinutes(5);
    await db.SaveChangesAsync();

    // SIMULATING SMS SENDING - Print to console
    Console.WriteLine($"\n==========================================");
    Console.WriteLine($"[SIMULATED SMS] To: {user.PhoneNumber ?? "No Phone Number"}");
    Console.WriteLine($"Your Qanoon Plus verification code is: {code}");
    Console.WriteLine($"==========================================\n");

    return Results.Ok(new { Requires2FA = true, Username = user.Username, Message = "تم إرسال كود التحقق إلى رقم جوالك." });
});

// --- Verify 2FA Endpoint ---
app.MapPost("/api/verify-2fa", async (AppDbContext db, Verify2FADto verifyDto) =>
{
    var user = await db.Users.FirstOrDefaultAsync(u => u.Username == verifyDto.Username);
    if (user == null) return Results.Unauthorized();

    if (user.TwoFactorCode != verifyDto.Code || user.TwoFactorExpiry < DateTime.UtcNow)
    {
        return Results.BadRequest(new { message = "الكود غير صحيح أو انتهت صلاحيته." });
    }

    // Code is valid, clear it
    user.TwoFactorCode = null;
    user.TwoFactorExpiry = null;
    await db.SaveChangesAsync();

    // Generate JWT
    var tokenHandler = new JwtSecurityTokenHandler();
    var key = Encoding.UTF8.GetBytes(jwtKey);
    var tokenDescriptor = new SecurityTokenDescriptor
    {
        Subject = new ClaimsIdentity(new[]
        {
            new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new Claim(ClaimTypes.Name, user.Username),
            new Claim(ClaimTypes.Role, user.Role)
        }),
        Expires = DateTime.UtcNow.AddDays(7),
        SigningCredentials = new SigningCredentials(new SymmetricSecurityKey(key), SecurityAlgorithms.HmacSha256Signature)
    };
    var token = tokenHandler.CreateToken(tokenDescriptor);

    return Results.Ok(new { Token = tokenHandler.WriteToken(token), Role = user.Role });
});

// --- Register Endpoint ---
app.MapPost("/api/register", async (AppDbContext db, UserRegisterDto registerDto) =>
{
    // Check if user already exists
    if (await db.Users.AnyAsync(u => u.Username == registerDto.Username))
        return Results.BadRequest(new { message = "اسم المستخدم موجود مسبقاً" });

    var newUser = new User
    {
        Username = registerDto.Username,
        PasswordHash = registerDto.Password, // For demo purposes, we keep it plain. In real world, HASH this!
        Role = "User",
        PhoneNumber = registerDto.PhoneNumber
    };

    db.Users.Add(newUser);
    await db.SaveChangesAsync();

    return Results.Ok(new { message = "تم إنشاء الحساب بنجاح" });
});

// --- Change Password Endpoint ---
app.MapPut("/api/users/change-password", async (AppDbContext db, ClaimsPrincipal principal, ChangePasswordDto dto) =>
{
    var username = principal.Identity?.Name;
    if (string.IsNullOrEmpty(username)) return Results.Unauthorized();

    var user = await db.Users.FirstOrDefaultAsync(u => u.Username == username);
    if (user == null) return Results.NotFound();

    if (user.PasswordHash != dto.CurrentPassword)
        return Results.BadRequest(new { message = "كلمة المرور الحالية غير صحيحة" });

    user.PasswordHash = dto.NewPassword;
    await db.SaveChangesAsync();

    return Results.Ok(new { message = "تم تغيير كلمة المرور بنجاح" });
}).RequireAuthorization();

// --- Articles Endpoints ---
app.MapGet("/api/articles", async (AppDbContext db) =>
{
    return await db.Articles.OrderByDescending(a => a.CreatedAt).ToListAsync();
});

app.MapGet("/api/articles/{id}", async (int id, AppDbContext db) =>
{
    var article = await db.Articles.FindAsync(id);
    return article != null ? Results.Ok(article) : Results.NotFound();
});

app.MapPost("/api/articles", async (AppDbContext db, Article article) =>
{
    db.Articles.Add(article);
    await db.SaveChangesAsync();
    return Results.Created($"/api/articles/{article.Id}", article);
}).RequireAuthorization(policy => policy.RequireRole("Admin"));

app.MapPut("/api/articles/{id}", async (int id, AppDbContext db, Article updatedArticle) =>
{
    var article = await db.Articles.FindAsync(id);
    if (article == null) return Results.NotFound();

    article.Title = updatedArticle.Title;
    article.Content = updatedArticle.Content;
    article.Excerpt = updatedArticle.Excerpt;

    await db.SaveChangesAsync();
    return Results.NoContent();
}).RequireAuthorization(policy => policy.RequireRole("Admin"));

app.MapDelete("/api/articles/{id}", async (int id, AppDbContext db) =>
{
    if (await db.Articles.FindAsync(id) is Article article)
    {
        db.Articles.Remove(article);
        await db.SaveChangesAsync();
        return Results.NoContent();
    }
    return Results.NotFound();
}).RequireAuthorization(policy => policy.RequireRole("Admin"));

// Fallback to index.html for unknown routes to allow SPA-like behavior
app.MapFallbackToFile("index.html");

app.Run();

public class UserLoginDto
{
    public string Username { get; set; } = string.Empty;
    public string Password { get; set; } = string.Empty;
}

public class Verify2FADto
{
    public string Username { get; set; } = string.Empty;
    public string Code { get; set; } = string.Empty;
}

public class UserRegisterDto
{
    public string Username { get; set; } = string.Empty;
    public string Password { get; set; } = string.Empty;
    public string PhoneNumber { get; set; } = string.Empty;
}

public class ChangePasswordDto
{
    public string CurrentPassword { get; set; } = string.Empty;
    public string NewPassword { get; set; } = string.Empty;
}
