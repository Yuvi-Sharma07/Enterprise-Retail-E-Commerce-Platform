package com.enterprise.ecommerce.config;

import com.enterprise.ecommerce.model.*;
import com.enterprise.ecommerce.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.util.*;

@Component
public class DataInitializer implements CommandLineRunner {

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private CustomerRepository customerRepository;

    @Autowired
    private CategoryRepository categoryRepository;

    @Autowired
    private BrandRepository brandRepository;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private InventoryRepository inventoryRepository;

    @Autowired
    private WarehouseRepository warehouseRepository;

    @Autowired
    private WarehouseStockRepository warehouseStockRepository;

    @Autowired
    private CouponRepository couponRepository;

    @Autowired
    private SupplierRepository supplierRepository;

    @Autowired
    private PurchaseOrderRepository purchaseOrderRepository;

    @Autowired
    private PasswordEncoder encoder;

    @Override
    @Transactional
    public void run(String... args) {

    System.out.println("========== DATA INITIALIZER STARTED ==========");
    try {

        // 1. Seed Roles
        bootstrapRoles();
System.out.println("Roles OK");

        // 2. Check if DB is already seeded
        System.out.println("Users Count = " + userRepository.count());

        if (productRepository.count() > 0) {
    System.out.println("Already Seeded");
    return;
}

        // 3. Reuse or Create Users
        System.out.println("Admin exists? " + userRepository.findByEmail("admin@ecomm.com").isPresent());
        User adminUser = userRepository.findByEmail("admin@ecomm.com")
                .orElseGet(() -> createUser("admin@ecomm.com", "admin123", RoleName.ROLE_ADMIN));
        System.out.println("Admin loaded/created");

        User managerUser = userRepository.findByEmail("manager@ecomm.com")
                .orElseGet(() -> createUser("manager@ecomm.com", "manager123", RoleName.ROLE_WAREHOUSE_MANAGER));
        System.out.println("Manager loaded/created");

        User supplierUser = userRepository.findByEmail("supplier@ecomm.com")
                .orElseGet(() -> createUser("supplier@ecomm.com", "supplier123", RoleName.ROLE_SUPPLIER));
        System.out.println("Supplier loaded/created");

        User customerUser = userRepository.findByEmail("customer@ecomm.com")
                .orElseGet(() -> createUser("customer@ecomm.com", "customer123", RoleName.ROLE_CUSTOMER));
        System.out.println("Customer loaded/created");

// Create customer profile only if missing
if (customerRepository.count() == 0) {
    Customer customer = Customer.builder()
            .user(customerUser)
            .firstName("Demo")
            .lastName("Customer")
            .phone("+1 555-0100")
            .address("742 Evergreen Terrace, Springfield")
            .build();

    customerRepository.save(customer);
    System.out.println("Customer Profile Created");
}
        // 5. Suppliers and purchase orders are seeded after the products (step 11).

        // 6. Seed Categories
        Category electronicsCat = createCategory("Electronics", "electronics");
        Category apparelCat = createCategory("Apparel", "apparel");
        Category footwearCat = createCategory("Footwear", "footwear");
        Category accessoriesCat = createCategory("Accessories", "accessories");
        Category sportsFitnessCat = createCategory("Sports & Fitness", "sports-fitness");
        Category kitchenCat = createCategory("Kitchen", "kitchen");
        Category homeFurnitureCat = createCategory("Home & Furniture", "home-furniture");

        // 7. Seed Brands
        Brand techcorpBrand = createBrand("TechCorp");
        Brand fitwearBrand = createBrand("FitWear");
        Brand strideBrand = createBrand("Stride");
        Brand northlineBrand = createBrand("Northline");
        Brand homestyleBrand = createBrand("HomeStyle");

        // 8. Seed Warehouses
        Warehouse nycWh = createWarehouse("NYC East Coast Hub", "New York City", 10000);
        Warehouse laWh = createWarehouse("LA West Coast Hub", "Los Angeles", 8000);

        // 9. Seed Products. Images are bundled with the backend under /images/products/
        // so they never depend on an external host.
        seed("Aura Smartwatch, White", "A clean, minimal smartwatch with an always-on display, heart-rate and sleep tracking, and up to five days of battery life. The soft silicone strap swaps out in seconds.", "199.00", "SKU-ELEC-0001", "aura-smartwatch-white", electronicsCat, techcorpBrand, nycWh, 60, laWh, 30);
        seed("Pulse Smartwatch, Midnight", "Built-in GPS, contactless payments and a bright AMOLED display in a slim aluminium case. Water resistant to 50 metres for swimming and runs in the rain.", "249.00", "SKU-ELEC-0002", "pulse-smartwatch-midnight", electronicsCat, techcorpBrand, nycWh, 67, laWh, 41);
        seed("Wireless Earbuds Pro", "Active noise cancellation, a transparency mode and 30 hours of total playback with the pocket-sized charging case. Sweat resistant and tuned for clear calls.", "129.00", "SKU-ELEC-0003", "wireless-earbuds-pro", electronicsCat, techcorpBrand, nycWh, 74, laWh, 52);
        seed("Studio Over-Ear Headphones", "Plush memory-foam cushions, 40 mm drivers and 35 hours of wireless listening. Folds flat into the included travel case.", "179.00", "SKU-ELEC-0004", "studio-over-ear-headphones", electronicsCat, techcorpBrand, nycWh, 81, laWh, 63);
        seed("Slim Wireless Keyboard", "Low-profile scissor keys with a quiet, precise feel. Pairs with up to three devices and charges over USB-C.", "69.00", "SKU-ELEC-0005", "slim-wireless-keyboard", electronicsCat, techcorpBrand, nycWh, 88, laWh, 34);
        seed("UltraBook 14 Laptop", "A 14-inch thin-and-light laptop with a full-HD display, 16 GB of memory and a 512 GB SSD. All-day battery in a 1.3 kg aluminium body.", "899.00", "SKU-ELEC-0006", "ultrabook-14-laptop", electronicsCat, techcorpBrand, nycWh, 95, laWh, 45);
        seed("Heavyweight Pullover Hoodie", "Brushed-back 400 gsm cotton fleece with a lined hood and a roomy kangaroo pocket. Garment-dyed for a soft, lived-in feel.", "59.00", "SKU-APPR-0001", "heavyweight-pullover-hoodie", apparelCat, fitwearBrand, nycWh, 102, laWh, 56);
        seed("Classic Crewneck Sweatshirt", "A relaxed crewneck in midweight organic cotton with ribbed cuffs and hem. Easy to layer over a tee or under a jacket.", "45.00", "SKU-APPR-0002", "classic-crewneck-sweatshirt", apparelCat, fitwearBrand, nycWh, 109, laWh, 67);
        seed("Chambray Button-Down Shirt", "Lightweight cotton chambray with a subtle polka-dot print, button-down collar and a single chest pocket.", "49.00", "SKU-APPR-0003", "chambray-button-down-shirt", apparelCat, fitwearBrand, nycWh, 66, laWh, 38);
        seed("Leather Biker Jacket", "Soft lambskin leather with an asymmetric zip, snap-down lapels and a quilted lining. Breaks in beautifully with wear.", "189.00", "SKU-APPR-0004", "leather-biker-jacket", apparelCat, fitwearBrand, nycWh, 3, laWh, 2);
        seed("Essential Graphic Tee", "A heavyweight 220 gsm cotton tee with a small chest print, tubular body and a collar that keeps its shape wash after wash.", "24.00", "SKU-APPR-0005", "essential-graphic-tee", apparelCat, fitwearBrand, nycWh, 80, laWh, 60);
        seed("Relaxed Denim Jeans", "Rigid 13 oz denim in a relaxed straight leg. Available in light, mid and dark washes that fade with your own wear.", "69.00", "SKU-APPR-0006", "relaxed-denim-jeans", apparelCat, fitwearBrand, nycWh, 87, laWh, 31);
        seed("Cloudstep Running Shoe", "A lightweight knit runner with a responsive foam midsole and a grippy rubber outsole for road and treadmill miles.", "119.00", "SKU-FOOT-0001", "cloudstep-runner", footwearCat, strideBrand, nycWh, 94, laWh, 42);
        seed("Canvas Low-Top Sneaker", "Durable cotton canvas, a cushioned insole and a vulcanised rubber sole. A timeless everyday sneaker.", "64.00", "SKU-FOOT-0002", "canvas-low-top-sneaker", footwearCat, strideBrand, nycWh, 101, laWh, 53);
        seed("Classic High-Top Sneaker", "The original high-top silhouette in bold red canvas with contrast stitching and a classic toe cap.", "59.00", "SKU-FOOT-0003", "classic-high-top-sneaker", footwearCat, strideBrand, nycWh, 108, laWh, 64);
        seed("Everyday Backpack", "A 20-litre water-resistant pack with a padded 15-inch laptop sleeve, quick-access front pocket and breathable back panel.", "79.00", "SKU-ACCS-0001", "everyday-backpack", accessoriesCat, northlineBrand, nycWh, 65, laWh, 35);
        seed("Heritage Leather Backpack", "Full-grain leather that develops a rich patina over time, with brass hardware and a cotton-lined interior.", "149.00", "SKU-ACCS-0002", "heritage-leather-backpack", accessoriesCat, northlineBrand, nycWh, 72, laWh, 46);
        seed("Insulated Steel Water Bottle", "Double-wall vacuum insulation keeps drinks cold for 24 hours or hot for 12. Leak-proof lid and a powder-coated grip. 750 ml.", "29.00", "SKU-SPRT-0001", "insulated-steel-bottle", sportsFitnessCat, fitwearBrand, nycWh, 79, laWh, 57);
        seed("Hex Dumbbell Pair, 5 kg", "Rubber-coated hex heads that won't roll away, with knurled chrome handles for a secure grip. Sold as a pair.", "49.00", "SKU-SPRT-0002", "hex-dumbbell-pair", sportsFitnessCat, fitwearBrand, nycWh, 86, laWh, 68);
        seed("Pro Grip Yoga Mat", "A 5 mm natural-rubber mat with a non-slip surface for hot and flowing practices. Comes with a carry strap.", "39.00", "SKU-SPRT-0003", "pro-grip-yoga-mat", sportsFitnessCat, fitwearBrand, nycWh, 93, laWh, 39);
        seed("Resistance Training Kit", "A compact home-gym set with a pair of 2 kg dumbbells and a looped resistance band for full-body strength work.", "35.00", "SKU-SPRT-0004", "resistance-training-kit", sportsFitnessCat, fitwearBrand, nycWh, 100, laWh, 50);
        seed("Protein Shaker Bottle", "A 700 ml BPA-free shaker with a mixing ball, leak-proof flip cap and measurement marks on the side.", "15.00", "SKU-SPRT-0005", "protein-shaker-bottle", sportsFitnessCat, fitwearBrand, nycWh, 107, laWh, 61);
        seed("Artisan Stand Mixer", "A 5-litre stainless steel bowl, ten speeds and a planetary mixing action. Includes a whisk, dough hook and flat beater.", "349.00", "SKU-KTCH-0001", "artisan-stand-mixer", kitchenCat, homestyleBrand, nycWh, 64, laWh, 32);
        seed("Personal Blender", "A 600 W blender for smoothies and shakes. Blend straight in the 700 ml cup, then twist on the lid and go.", "59.00", "SKU-KTCH-0002", "personal-blender", kitchenCat, homestyleBrand, nycWh, 71, laWh, 43);
        seed("White Ceramic Mug", "A 350 ml stoneware mug with a generous handle and a glossy glaze. Dishwasher and microwave safe.", "14.00", "SKU-KTCH-0003", "white-ceramic-mug", kitchenCat, homestyleBrand, nycWh, 78, laWh, 54);
        seed("Stoneware Cup Set of 4", "Handmade stoneware cups with a raw clay base and a soft matte glaze. Each one is slightly different.", "32.00", "SKU-KTCH-0004", "stoneware-cup-set", kitchenCat, homestyleBrand, nycWh, 85, laWh, 65);
        seed("Chef Knife Set with Roll", "Five high-carbon steel knives with wooden handles, stored in a waxed-canvas knife roll for the kitchen or travel.", "119.00", "SKU-KTCH-0005", "chef-knife-set", kitchenCat, homestyleBrand, nycWh, 92, laWh, 36);
        seed("Arc Floor Lamp", "A matte-grey steel floor lamp with an adjustable shade that directs warm light exactly where you read.", "89.00", "SKU-HOME-0001", "arc-floor-lamp", homeFurnitureCat, homestyleBrand, nycWh, 99, laWh, 47);
        seed("Wooden Bar Stool", "Solid beech with a smooth whitewashed finish and a footrest rail. Counter height at 65 cm.", "79.00", "SKU-HOME-0002", "wooden-bar-stool", homeFurnitureCat, homestyleBrand, nycWh, 106, laWh, 58);
        seed("Upholstered Dining Chair", "A curved wingback chair in soft grey fabric on tapered oak legs. Comfortable enough for long dinners.", "129.00", "SKU-HOME-0003", "upholstered-dining-chair", homeFurnitureCat, homestyleBrand, nycWh, 63, laWh, 69);
        seed("Velvet Three-Seat Sofa", "Deep emerald velvet, plush feather-wrapped cushions and slim walnut legs. Seats three comfortably.", "899.00", "SKU-HOME-0004", "velvet-three-seat-sofa", homeFurnitureCat, homestyleBrand, nycWh, 3, laWh, 2);

        // 10. Seed Coupons
        createCoupon("SUMMER20", DiscountType.PERCENTAGE, new BigDecimal("20.00"), 100);
        createCoupon("WELCOME10", DiscountType.FLAT, new BigDecimal("10.00"), 200);

        // 11. Seed suppliers and a few purchase orders so the supplier and
        // warehouse dashboards have something to work with.
        Supplier acme = createSupplier("Acme Electronics Supply", "orders@acme-supply.example", "+1 212 555 0142", "88 Harbor Rd, Newark, NJ");
        Supplier evergreen = createSupplier("Evergreen Home Goods", "sales@evergreen-home.example", "+1 503 555 0199", "410 Mill St, Portland, OR");
        createPurchaseOrder(acme, nycWh, "SKU-ELEC-0001", 40, PurchaseOrderStatus.PENDING, null);
        createPurchaseOrder(acme, laWh, "SKU-ELEC-0003", 60, PurchaseOrderStatus.APPROVED, null);
        createPurchaseOrder(acme, nycWh, "SKU-ELEC-0006", 15, PurchaseOrderStatus.SHIPPED, "1Z999AA10123456784");
        createPurchaseOrder(evergreen, laWh, "SKU-HOME-0004", 10, PurchaseOrderStatus.PENDING, null);
        createPurchaseOrder(evergreen, nycWh, "SKU-KTCH-0005", 25, PurchaseOrderStatus.SHIPPED, "9400111899223856612345");

       System.out.println("--- ENTERPRISE E-COMMERCE SEED DATA INITIALIZED SUCCESSFUL ---");
System.out.println("========== DATA INITIALIZER COMPLETED ==========");

} catch (Exception e) {
    System.err.println("========== SEED FAILED ==========");
    e.printStackTrace();
    throw new RuntimeException(e);
}
    }

    private void bootstrapRoles() {
        for (RoleName roleName : RoleName.values()) {
            if (roleRepository.findByName(roleName).isEmpty()) {
                roleRepository.save(Role.builder().name(roleName).build());
            }
        }
    }

    private User createUser(String email, String password, RoleName roleName) {
        Role role = roleRepository.findByName(roleName)
                .orElseThrow(() -> new RuntimeException("Role not found: " + roleName));
        User user = User.builder()
                .email(email)
                .password(encoder.encode(password))
                .enabled(true)
                .roles(Set.of(role))
                .build();
        return userRepository.save(user);
    }

    private void seed(String name, String desc, String price, String sku, String imageSlug,
                      Category cat, Brand brand, Warehouse w1, int qty1, Warehouse w2, int qty2) {
        Product p = createProduct(name, desc, new BigDecimal(price), sku,
                "/images/products/" + imageSlug + ".jpg", cat, brand);
        createStock(w1, p, qty1);
        createStock(w2, p, qty2);
    }

    private Category createCategory(String name, String slug) {
        Category category = Category.builder()
                .name(name)
                .slug(slug)
                .build();
        return categoryRepository.save(category);
    }

    private Brand createBrand(String name) {
        Brand brand = Brand.builder()
                .name(name)
                .build();
        return brandRepository.save(brand);
    }

    private Product createProduct(String name, String desc, BigDecimal price, String sku, String imageUrl, Category cat, Brand b) {
        Product p = Product.builder()
                .name(name)
                .description(desc)
                .price(price)
                .sku(sku)
                .barcode(sku + "-BC")
                .imageUrl(imageUrl)
                .category(cat)
                .brand(b)
                .active(true)
                .build();
        return productRepository.save(p);
    }

    private Warehouse createWarehouse(String name, String location, int cap) {
        Warehouse w = Warehouse.builder()
                .name(name)
                .location(location)
                .maxCapacity(cap)
                .build();
        return warehouseRepository.save(w);
    }

    private void createStock(Warehouse w, Product p, int qty) {
        WarehouseStock stock = WarehouseStock.builder()
                .warehouse(w)
                .product(p)
                .stockQuantity(qty)
                .build();
        warehouseStockRepository.save(stock);
        
        // Update product aggregated stock in Inventory table
        Inventory inv = inventoryRepository.findByProductId(p.getId())
                .orElse(Inventory.builder()
                        .product(p)
                        .currentStock(0)
                        .reservedStock(0)
                        .availableStock(0)
                        .lowStockThreshold(10)
                        .build());
        
        inv.setCurrentStock(inv.getCurrentStock() + qty);
        inv.syncAvailableStock();
        inventoryRepository.save(inv);

        // Update transient or DTO display values during querying - db relies on warehouse stocks aggregation
    }

    private Supplier createSupplier(String name, String email, String phone, String address) {
        return supplierRepository.save(Supplier.builder()
                .name(name)
                .contactEmail(email)
                .phone(phone)
                .address(address)
                .build());
    }

    private void createPurchaseOrder(Supplier supplier, Warehouse warehouse, String sku, int quantity,
                                     PurchaseOrderStatus status, String trackingNumber) {
        Product product = productRepository.findAll().stream()
                .filter(p -> sku.equals(p.getSku()))
                .findFirst()
                .orElseThrow(() -> new IllegalStateException("Seed product missing: " + sku));
        purchaseOrderRepository.save(PurchaseOrder.builder()
                .supplier(supplier)
                .warehouse(warehouse)
                .product(product)
                .quantity(quantity)
                .status(status)
                .deliveryTrackingNumber(trackingNumber)
                .build());
    }

    private void createCoupon(String code, DiscountType type, BigDecimal value, int limit) {
        Coupon c = Coupon.builder()
                .code(code)
                .discountType(type)
                .discountValue(value)
                .usageLimit(limit)
                .usageCount(0)
                .active(true)
                .expiryDate(java.time.LocalDateTime.now().plusDays(30))
                .build();
        couponRepository.save(c);
    }
}
