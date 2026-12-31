"""Starter content, taken from the original Guruji Sangat Portland page."""

SATSANG_DESCRIPTION = """\
Join us in remembrance of Guruji through shabads, Shiv Puran reading and the sharing of satsangs.

5:40-6:40 PM  Shabads
6:40-6:50 PM  Shiv Puran (English)
6:50-7:05 PM  Share Satsang"""

COMMANDMENTS = "https://www.gurujimaharaj.com/gurujibani{}.html"

# Paraphrased reflections on published sources, not direct quotations of Guruji.
READINGS = [
    {
        "title": "Patience and trust",
        "body": "Some moments invite us to trust more, while others ask us to be more patient.\n"
        "We can acknowledge that both qualities need nurturing.\n"
        "Spiritual growth is not a pursuit of human perfection.\n"
        "Remain open to what lies beyond the limits of your own understanding.",
        "source": "Pradakshina · page 25 · Author's reflection",
        "source_url": None,
    },
    {
        "title": "Selfless seva",
        "body": "Let your service come from a sincere desire to help.\n"
        "Do not make your kindness conditional on receiving something in return.\n"
        "Seva loses its selfless spirit when it becomes a bargain.\n"
        "Offer what you can without keeping account of what you might receive.",
        "source": "Guruji's Commandments · Part 3",
        "source_url": COMMANDMENTS.format(3),
    },
    {
        "title": "A personal connection",
        "body": "Nurture your own relationship with Guruji.\n"
        "Physical distance need not prevent you from expressing your devotion.\n"
        "If you cannot visit, you may speak to his photograph in prayer.\n"
        "Remember your Guru even in the ordinary moments of your day.",
        "source": "Guruji's Commandments · Part 3",
        "source_url": COMMANDMENTS.format(3),
    },
    {
        "title": "Freedom from judgment",
        "body": "Do not give other people's opinions power over your inner life.\n"
        "Avoid speaking maliciously about others.\n"
        "Choose not to insult, accuse or wish harm upon anyone.\n"
        "Let goodwill guide the way you meet people throughout your day.",
        "source": "Guruji's Commandments · Part 1",
        "source_url": COMMANDMENTS.format(""),
    },
    {
        "title": "Quiet devotion",
        "body": "Let prayer be a private expression of your devotion.\n"
        "You do not need others to notice your spiritual practice.\n"
        "Offer charity quietly, without drawing attention to yourself.\n"
        "Give with dignity and respect for the person receiving your help.",
        "source": "Guruji's Commandments · Part 2",
        "source_url": COMMANDMENTS.format(2),
    },
    {
        "title": "Love within the family",
        "body": "Treat your spouse with the warmth of a close friendship.\n"
        "Build a friendly relationship with your children.\n"
        "Never resort to hitting them.\n"
        "Care for your parents and make serving them part of your spiritual life.",
        "source": "Guruji's Commandments · Part 3",
        "source_url": COMMANDMENTS.format(3),
    },
    {
        "title": "Learning through everyday moments",
        "body": "In her account of life with Guruji, Sukhmani recalls finding lessons in everyday "
        "conversations.\n"
        "Even lighthearted exchanges could carry a deeper significance for her.\n"
        "She describes a teacher who lived the principles he taught.\n"
        "Her reflections invite readers to look beyond the surface of ordinary experiences.",
        "source": "Surcharged with Divine Love · pages 9-10 · Author's account",
        "source_url": None,
    },
    {
        "title": "Love beyond differences",
        "body": "Look beyond the labels that divide people.\n"
        "Recognize compassion and service as shared values across faiths.\n"
        "Help others without discriminating against their backgrounds.\n"
        "When you cannot offer help, take care not to cause harm.",
        "source": "Guruji's Commandments · Part 1",
        "source_url": COMMANDMENTS.format(""),
    },
]

# Sample music for the library and Sangat Radio. Each one was checked to play when embedded.
SONGS = [
    ("QP7NglCWLB8", "Gur Ka Darshan", "Guru Ji Bademandir Delhi", "Guruji shabads"),
    ("2-Dj10Tqlnw", "Chaupai Sahib", "Gurujiblessin", "Guruji shabads"),
    ("2heH03gGiY4", "Guruji's popular shabads", "Guruji - The Divine Blessings", "Guruji shabads"),
    ("EQECgSmkvx0", "Guruji's favourite shabads", "Gurasis Om 777", "Guruji shabads"),
    ("3jyYwpbNHbs", "Mul Mantra", "Snatam Kaur", "Mantra & meditation"),
    ("1IllciBS9Js", "Mool Mantra Meditation", "Snatam Kaur", "Mantra & meditation"),
    ("uyJNLpPGSDw", "Om Namah Shivay", "Strumm Spiritual", "Mantra & meditation"),
    ("p7b6R7f7Ipc", "Om Namah Shivaya", "Gurudev Sri Sri Ravi Shankar", "Mantra & meditation"),
    ("83csQRP7IP0", "Shiv Shiva", "Nitya Bhakti", "Shiv bhajans"),
    ("ldORX1LSy0Y", "Ganga Dharay Shiv", "Amrit Bhajan Official", "Shiv bhajans"),
    ("WZ5_MWPiWkQ", "Bansuri flute for calm", "Buddha's Flute", "Quiet flute"),
    ("61u5nRzS6cg", "Krishna flute raga", "Buddha's Flute", "Quiet flute"),
]
