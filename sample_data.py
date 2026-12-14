from catalog import CATALOG_CHECKED_ON, IKEA_BAHRAIN_CATALOG


SAMPLE_DESIGN_DATA = {
    "room": {
        "room_type": "Living room",
        "photos": [{
            "src": "./assets/sample-room.svg",
            "alt": "Illustration of a small living room with a window, sofa, side table, and plant",
            "caption": "Illustration only; it is not a photo of a real room.",
        }],
        "features": {
            "walls": "Warm white painted walls",
            "floor": "Light oak wood",
            "windows": "One window on a long wall",
            "lighting": "Single ceiling light",
            "existing_furniture": "A small bookcase the resident wants to keep",
        },
        "dimensions": {
            "length": 420,
            "width": 360,
            "height": 250,
            "unit": "cm",
            "confidence": "low",
        },
        "household_needs": {
            "kids": False,
            "pets": False,
            "work_from_home": False,
            "rental_restrictions": "No permanent changes in this fictional example",
        },
        "keep_list": ["Small bookcase"],
        "region": {"country": "Bahrain", "currency": "BHD"},
    },
    "user_style_profile": {
        "styles": ["Warm modern", "Natural textures"],
        "inspiration_images": [],
        "disliked_styles": ["Industrial"],
    },
    "analysis": {
        "strengths": [
            "A window may bring in natural light; confirm its size and direction.",
            "The small bookcase can remain part of the room.",
            "The light floor is a flexible starting point.",
        ],
        "problems": [
            "The current layout is not documented in enough detail to assess circulation.",
            "The lighting setup is unclear beyond one ceiling light.",
            "Exact room and opening measurements need confirmation.",
        ],
    },
    "budget": {"total": 1800, "currency": "BHD", "buffer_percent": 8},
    "concepts": [
        {
            "id": "quiet-natural",
            "name": "Quiet Natural",
            "mood": "Calm, light, and grounded with soft greens and natural textures.",
            "image": {
                "src": "https://www.ikea.com/bh/en/images/p/5484acf3238e4408/glostad-3-seat-sofa-knisa-dark-grey/PE917294.jpg?f=xl",
                "fallback_src": "./assets/concept-natural.svg",
                "alt": "IKEA Bahrain staged living room with a GLOSTAD sofa, botanical prints, lamp, and rug",
                "caption": "IKEA Bahrain room reference; not a render of your room.",
                "source_url": "https://www.ikea.com/bh/en/p/glostad-3-seat-sofa-knisa-dark-grey-40573285/",
            },
            "colors": [
                {"name": "Sage", "hex": "#82947b"},
                {"name": "Warm cream", "hex": "#e9dfcd"},
                {"name": "Soft clay", "hex": "#b78368"},
                {"name": "Deep olive", "hex": "#465748"},
            ],
            "recommendations": [],
            "layout": {
                "focal_point": "Use the window as a visual focal point if its position and clearance allow.",
                "notes": [
                    "Keep the bookcase; confirm it does not block the window or a walking route.",
                    "Consider a flexible seating arrangement only after measuring the room and furniture.",
                    "Leave door and window access clear; an 80 cm route has not been verified.",
                ],
                "minimum_clearance_cm": None,
                "doors_windows_clear": False,
            },
        },
        {
            "id": "soft-contemporary",
            "name": "Soft Contemporary",
            "mood": "Simple shapes and warm neutrals, with a little contrast for definition.",
            "image": {
                "src": "https://www.ikea.com/bh/en/images/p/5a9bb51a7e8e4bb5/billy-bookcase-white/PE845796.jpg?f=xl",
                "fallback_src": "./assets/concept-contemporary.svg",
                "alt": "IKEA Bahrain staged room with a BILLY bookcase, window, and reading chair",
                "caption": "IKEA Bahrain room reference; not a render of your room.",
                "source_url": "https://www.ikea.com/bh/en/p/billy-bookcase-white-30263844/",
            },
            "colors": [
                {"name": "Ivory", "hex": "#eee8dc"},
                {"name": "Blue-gray", "hex": "#798a91"},
                {"name": "Walnut", "hex": "#76533f"},
                {"name": "Charcoal", "hex": "#3e4748"},
            ],
            "recommendations": [],
            "layout": {
                "focal_point": "Keep attention on the window or another focal point after confirming the room in person.",
                "notes": [
                    "Retain the existing bookcase and check its actual footprint before planning around it.",
                    "Avoid placing furniture where it could obstruct doors, windows, or the main route.",
                    "Exact placement and walkway widths are unknown until measurements are checked.",
                ],
                "minimum_clearance_cm": None,
                "doors_windows_clear": False,
            },
        },
        {
            "id": "fresh-color",
            "name": "Fresh Color",
            "mood": "A cheerful but balanced mix of muted blue, leafy green, and soft apricot.",
            "image": {
                "src": "https://www.ikea.com/bh/en/images/p/718ab5783d276a60/barlast-floor-lamp-black-white/PE805131.jpg?f=xl",
                "fallback_src": "./assets/concept-fresh-color.svg",
                "alt": "IKEA Bahrain staged living room with a sofa, floor lamp, framed art, and plant",
                "caption": "IKEA Bahrain room reference; not a render of your room.",
                "source_url": "https://www.ikea.com/bh/en/p/barlast-floor-lamp-black-white-50437810/",
            },
            "colors": [
                {"name": "Muted blue", "hex": "#7795a2"},
                {"name": "Leaf green", "hex": "#74866a"},
                {"name": "Apricot", "hex": "#d59b75"},
                {"name": "Soft white", "hex": "#f1eee5"},
            ],
            "recommendations": [],
            "layout": {
                "focal_point": "Choose the window or a kept item as the focal point once the layout is confirmed.",
                "notes": [
                    "Use color through movable accents first; this fictional example has rental restrictions.",
                    "Keep the bookcase and leave its access unobstructed.",
                    "No furniture fit or walkway measurements have been verified.",
                ],
                "minimum_clearance_cm": None,
                "doors_windows_clear": False,
            },
        },
    ],
    "selected_concept_id": "quiet-natural",
    "product_catalog": IKEA_BAHRAIN_CATALOG,
    "catalog_checked_on": CATALOG_CHECKED_ON,
}
