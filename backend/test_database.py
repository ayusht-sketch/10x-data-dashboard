from database import create_table, insert_rows, read_all, get_columns

headers = ["Name", "Product", "Amount", "Date"]
rows = [
    ["Alice Chen", "Laptop", 1299.00, "2026-04-10"],
    ["Bob Patel", "Monitor", 349.50, "2026-04-12"],
    ["Carla Nguyen", "Keyboard", 89.99, "2026-04-15"],
]

create_table("test_sales", headers)
insert_rows("test_sales", headers, rows)

print("Columns:")
print(get_columns("test_sales"))

print("\nRows:")
for row in read_all("test_sales"):
    print(row)
