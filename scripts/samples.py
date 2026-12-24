# The sample Excel files of Add from Excel → Sample files (public/samples). Run: python scripts/samples.py (needs openpyxl and pillow).
# Photos: scripts/sample-photos, one for each of 36 kinds of product, made with Figma AI.
# Every product is in one file only, so the files can be added one after another. The 50-product file with photos is kept as it is.
import random
import re
import zipfile
from pathlib import Path
from openpyxl import Workbook
from openpyxl.drawing.image import Image
from openpyxl.styles import Font, PatternFill
from openpyxl.utils import get_column_letter

OUT = Path(__file__).parent.parent / 'public' / 'samples'
PHOTOS = {p.stem: p for p in (Path(__file__).parent / 'sample-photos').glob('*.jpg')}
R = random.Random(7)

BRANDS = '''Morning Farm|Golden Leaf|Daily Basket|Happy Cow|Green Valley|Village Gold|Sunrise|Blue Lotus|Royal Taste|Home Style|Pure Choice|Fresh Day|Red Chakki|Silver Spoon|Mango Tree
City Fresh|Hill Top|Good Earth|Little Chef|Corner Lane|Grand Mom|Coconut Grove|River Side|Star Kitchen|White Swan|Peacock Gold|Temple Town|Family First|Smart Buy|Simple Living
Classic|Desi Tadka|Rich Farm|Tasty Bite|Lotus Pond|Old Town|New Harvest|Sweet Home|Rainbow|Diamond|Crown|Bright Day|Banyan|Jasmine|Marigold|Tulsi Garden|Spice Route|Three Bells|Rangoli|Swad Ghar
Yellow Door|Kitchen Joy|Moon Light|Seven Hills|Asha|Utsav|Amrit Dhara|Khushi|Anand Ghar|Surya Kiran|Chhota Shop|Gully Fresh'''.replace('\n', '|').split('|')

# category: HSN, GST, then sub-category: products (name, unit, MRP of the smallest, sizes)
G, L, P = ['100 g', '250 g', '500 g'], ['200 ml', '500 ml', '1 L'], ['Pack of 2', 'Pack of 4', 'Pack of 6']
GOODS = {
    'Dairy, Bread & Eggs': ('0402', 5, {'Milk': [('Full Cream Milk', 'Pack', 28, L), ('Cow Milk', 'Pack', 26, L)], 'Curd & Yogurt': [('Thick Curd', 'Pack', 30, G), ('Mango Yogurt', 'Piece', 35, G)],
        'Paneer & Tofu': [('Malai Paneer', 'Pack', 60, G), ('Soya Tofu', 'Pack', 50, G)], 'Cheese': [('Cheese Slices', 'Pack', 85, G), ('Cheese Cubes', 'Pack', 80, G)],
        'Butter & Spreads': [('Salted Butter', 'Pack', 58, G), ('Peanut Butter', 'Bottle', 90, G)], 'Eggs': [('Brown Eggs', 'Box', 32, P)], 'Bread & Pav': [('Brown Bread', 'Pack', 45, G), ('Burger Buns', 'Pack', 35, P)]}),
    'Ghee, Cream & Khoa': ('0405', 5, {'Desi Ghee': [('Cow Ghee', 'Bottle', 160, L), ('Buffalo Ghee', 'Bottle', 150, L)], 'Fresh Cream': [('Cooking Cream', 'Pack', 65, L)], 'Khoa & Mawa': [('Fresh Khoa', 'Pack', 70, G)], 'Malai': [('Fresh Malai', 'Pack', 60, G)]}),
    'Dairy Drinks': ('2202', 5, {'Flavoured Milk': [('Kesar Badam Milk', 'Bottle', 35, L), ('Chocolate Milk', 'Bottle', 35, L)], 'Lassi & Chaas': [('Sweet Lassi', 'Bottle', 25, L), ('Jeera Chaas', 'Pack', 15, L)],
        'Milkshakes': [('Mango Milkshake', 'Bottle', 45, L), ('Strawberry Milkshake', 'Bottle', 45, L)], 'Protein Shakes': [('Vanilla Protein Shake', 'Bottle', 110, L)]}),
    'Ice Creams & Desserts': ('2105', 5, {'Cones & Cups': [('Vanilla Cup', 'Piece', 20, G), ('Chocolate Cone', 'Piece', 35, G)], 'Family Packs': [('Kesar Pista Ice Cream', 'Box', 140, L), ('Black Currant Ice Cream', 'Box', 135, L)],
        'Kulfi': [('Malai Kulfi', 'Piece', 25, P)], 'Desserts': [('Rabdi', 'Box', 80, G), ('Shrikhand', 'Box', 60, G)]}),
    'Sweets & Chocolates': ('1704', 5, {'Indian Sweets': [('Kaju Katli', 'Box', 160, G), ('Soan Papdi', 'Box', 55, G), ('Besan Laddu', 'Box', 70, G)], 'Chocolates': [('Dark Chocolate', 'Piece', 90, G), ('Milk Chocolate', 'Piece', 60, G)],
        'Candies': [('Orange Candy', 'Pack', 20, G), ('Tamarind Candy', 'Pack', 20, G)], 'Gift Packs': [('Chocolate Gift Pack', 'Box', 220, G)]}),
    'Bakery & Biscuits': ('1905', 5, {'Cookies': [('Butter Cookies', 'Pack', 40, G), ('Atta Cookies', 'Pack', 38, G), ('Coconut Cookies', 'Pack', 35, G)], 'Cream Biscuits': [('Orange Cream Biscuits', 'Pack', 25, G), ('Chocolate Cream Biscuits', 'Pack', 28, G)],
        'Rusk & Toast': [('Suji Rusk', 'Pack', 35, G), ('Milk Toast', 'Pack', 38, G)], 'Cakes & Muffins': [('Fruit Cake', 'Piece', 60, G), ('Vanilla Muffin', 'Piece', 30, P)]}),
    'Instant Food': ('1902', 5, {'Noodles': [('Masala Noodles', 'Pack', 20, G), ('Atta Noodles', 'Pack', 25, G)], 'Pasta': [('Macaroni', 'Pack', 35, G), ('Masala Pasta', 'Pack', 38, G)], 'Soups': [('Tomato Soup Mix', 'Pack', 40, G), ('Veg Soup Mix', 'Pack', 42, G)],
        'Ready Meals': [('Dal Makhani', 'Pack', 85, G), ('Veg Pulao', 'Pack', 80, G), ('Poha Mix', 'Pack', 35, G)]}),
    'Frozen Veg & Breads': ('0710', 5, {'Frozen Peas & Corn': [('Frozen Peas', 'Pack', 40, G), ('Frozen Sweet Corn', 'Pack', 45, G)], 'Mixed Veg': [('Frozen Mixed Veg', 'Pack', 45, G)], 'Parathas': [('Plain Paratha', 'Pack', 50, P), ('Onion Paratha', 'Pack', 60, P)],
        'Frozen Snacks': [('French Fries', 'Pack', 60, G), ('Veg Cutlet', 'Pack', 75, G)]}),
    'Ready to Cook': ('2106', 5, {'Kebabs & Tikkas': [('Hara Bhara Kebab', 'Pack', 95, G)], 'Marinated Meat': [('Tandoori Chicken', 'Pack', 130, G)], 'Batters': [('Dosa Batter', 'Pack', 40, G), ('Vada Batter', 'Pack', 45, G)], 'Momos': [('Paneer Momos', 'Pack', 90, G)]}),
    'Dry Fruits & Nuts': ('0802', 5, {'Almonds': [('Almonds', 'Pack', 110, G), ('Roasted Almonds', 'Pack', 125, G)], 'Cashews': [('Whole Cashews', 'Pack', 120, G)], 'Raisins': [('Green Raisins', 'Pack', 55, G)], 'Dates': [('Seedless Dates', 'Pack', 50, G)], 'Mixed Nuts': [('Mixed Nuts', 'Pack', 130, G)]}),
    'Spices & Masalas': ('0910', 5, {'Whole Spices': [('Whole Jeera', 'Pack', 45, G), ('Black Pepper', 'Pack', 95, G), ('Mustard Seeds', 'Pack', 20, G)], 'Powdered Spices': [('Turmeric Powder', 'Pack', 30, G), ('Chilli Powder', 'Pack', 45, G), ('Coriander Powder', 'Pack', 30, G)],
        'Blended Masalas': [('Garam Masala', 'Pack', 70, G), ('Sambar Masala', 'Pack', 55, G), ('Chaat Masala', 'Pack', 50, G)], 'Salt & Sugar': [('Rock Salt', 'Pack', 25, G), ('Brown Sugar', 'Pack', 35, G)]}),
    'Gift Boxes': ('2008', 5, {'Dry Fruit Boxes': [('Dry Fruit Gift Box', 'Box', 320, G)], 'Festive Hampers': [('Festive Hamper', 'Box', 480, P)], 'Sweet Boxes': [('Mixed Sweets Box', 'Box', 240, G)]}),
}
HEADINGS = {'Product name': 44, 'MRP': 12, 'Purchase price': 16, 'Discount': 12, 'Stock in hand': 15, 'Unit': 10, 'Barcode': 18, 'Category': 24, 'Sub-category': 20, 'Variants': 30,
            'Brand': 20, 'HSN code': 12, 'GST': 8, 'Low stock alert': 16, 'Expiry date': 14, 'Photo': 10}
NAME, MRP, COST, OFF, STOCK, UNIT, CODE, CAT, SUB, VARIANTS, BRAND, HSN, GST, LOW, EXPIRY, PHOTO = range(len(HEADINGS))

made = 0
def barcode():
    """An own EAN-13 for every product."""
    global made
    made += 1
    d = f'89076{20000 + made:07d}'
    return d + str(-sum(int(c) * (3 if i % 2 else 1) for i, c in enumerate(d)) % 10)

def short_codes(rows):
    """10-digit barcodes, and none on about 4 of 10 products: for trying "Generate missing barcodes"."""
    for row, code in zip(rows, R.sample(range(10_000_000, 100_000_000), len(rows))): row[CODE] = None if R.random() < .4 else f'89{code}'

def product(brand, cat, sub, item, size):
    hsn, gst, _ = GOODS[cat]
    name, unit, base, sizes = item
    mrp = round(base * R.uniform(.9, 1.2) * (1, 2.2, 4)[size])
    cost = lambda m: max(1, round(m * R.uniform(.62, .74)))
    row = [f'{brand} {name} {sizes[size]}', mrp, cost(mrp), R.choice([None, None, '5%', '10%', '12%']), R.randint(6, 160), unit, barcode(), cat, sub, None,
           brand, hsn, f'{gst}%', R.choice([5, 10, 12]), f'{R.randint(1, 28):02d}-{R.randint(1, 12):02d}-{R.choice([2027, 2028])}', None]
    if cat in ('Dairy Drinks', 'Bakery & Biscuits') and R.random() < .12:  # one row, a price and stock for each variant
        more = round(mrp * 1.8)
        row[MRP], row[COST], row[STOCK] = f'{mrp}, {more}', f'{row[COST]}, {cost(more)}', f'{R.randint(6, 60)}, {R.randint(6, 60)}'
        row[VARIANTS] = 'Pack: Single, Double'
    return row

def spoil(rows, count):
    """One mistake in each of `count` products, spread over the file."""
    def set_to(col, value):
        def go(row, other): row[col] = value
        return go
    def copy(col):
        def go(row, other):
            if not other[col]: other[col] = '8900000001'  # nothing to repeat
            row[col] = other[col]
        return go
    def dear(row, other): row[COST] = row[MRP] + 25
    kinds = [set_to(MRP, None), copy(CODE), set_to(CAT, 'Stationery'), dear, set_to(NAME, None), set_to(UNIT, 'Tray'), copy(NAME), set_to(STOCK, 'two dozen'),
             set_to(CODE, '8.90762E+12'), set_to(EXPIRY, '31-02-2027'), set_to(OFF, 'ten'), set_to(HSN, 'not sure')]
    step = len(rows) // count
    for i in range(count):
        at = i * step + 1
        while rows[at][VARIANTS]: at += 1  # plain products only, so each is one thing to put right
        kinds[i % len(kinds)](rows[at], rows[at - 1])
        if kinds[i % len(kinds)] is kinds[2]: rows[at][SUB] = None

def share_photos(path):
    """openpyxl saves a photo again for every row that has it; this keeps one of each, so the file stays small."""
    with zipfile.ZipFile(path) as z: parts = {n: z.read(n) for n in z.namelist()}
    first, same = {}, {}
    for n in [n for n in parts if n.startswith('xl/media/')]: same[n] = first.setdefault(parts[n], n)
    with zipfile.ZipFile(path, 'w', zipfile.ZIP_DEFLATED) as z:
        for n, data in parts.items():
            if same.get(n, n) != n: continue
            if n.startswith('xl/drawings/_rels/'): data = re.sub(rb'/(xl/media/[^"]+)', lambda m: b'/' + same[m[1].decode()].encode(), data)
            z.writestr(n, data)

def save(name, rows, items):
    book = Workbook()
    sheet = book.active
    sheet.title = 'Products'
    sheet.append(list(HEADINGS))
    for row in rows: sheet.append(row)
    for i, (cell, width) in enumerate(zip(sheet[1], HEADINGS.values()), 1):
        cell.font, cell.fill = Font(bold=True, color='261F8E'), PatternFill('solid', fgColor='E9E8F7')
        sheet.column_dimensions[get_column_letter(i)].width = width
    for at, item in enumerate(items, 2):
        if item not in PHOTOS: continue
        photo = Image(PHOTOS[item])
        photo.width = photo.height = 44
        sheet.add_image(photo, f'{get_column_letter(PHOTO + 1)}{at}')
        sheet.row_dimensions[at].height = 36
    sheet.freeze_panes = 'B2'
    book.save(OUT / f'{name}.xlsx')
    share_photos(OUT / f'{name}.xlsx')

every = [(b, cat, sub, item, size) for b in BRANDS for cat, (_, _, subs) in GOODS.items() for sub, items in subs.items() for item in items for size in range(3)]
R.shuffle(every)
for count, wrong in ((200, 0), (3000, 0), (4000, 0), (50, 12), (200, 24), (3000, 60), (4000, 84), (1000, 0), (1000, 36)):
    picked, every = every[:count], every[count:]
    assert len(picked) == count
    picked.sort(key=lambda p: list(GOODS).index(p[1]))
    rows = [product(*p) for p in picked]
    if count == 1000: short_codes(rows)
    if wrong: spoil(rows, wrong)
    save(f'{count}-products{"-with-mistakes" if wrong else ""}', rows, [p[3][0] for p in picked])
