import sys
from PIL import Image, ImageDraw

def crop_to_circle(img_path, output_path):
    try:
        img = Image.open(img_path).convert("RGBA")
        
        # Ensure it's square
        width, height = img.size
        min_dim = min(width, height)
        
        # Crop to square first if needed
        if width != height:
            left = (width - min_dim) / 2
            top = (height - min_dim) / 2
            right = (width + min_dim) / 2
            bottom = (height + min_dim) / 2
            img = img.crop((left, top, right, bottom))
            
        mask = Image.new('L', img.size, 0)
        draw = ImageDraw.Draw(mask)
        draw.ellipse((0, 0) + img.size, fill=255)
        
        result = Image.new('RGBA', img.size)
        result.paste(img, (0, 0), mask)
        
        result.save(output_path)
        print("Success")
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    crop_to_circle("frontend/public/logo.png", "frontend/public/logo-circle.png")
