import json

letter_to_index = {'A': 0, 'B': 1, 'C': 2, 'D': 3}

# Answer key from user (1-indexed)
answers = {
    1:'B', 2:'B', 3:'C', 4:'A', 5:'B', 6:'C', 7:'C', 8:'B', 9:'B', 10:'A',
    11:'B', 12:'B', 13:'C', 14:'B', 15:'C', 16:'A', 17:'B', 18:'C', 19:'A', 20:'B',
    21:'A', 22:'C', 23:'B', 24:'B', 25:'C', 26:'C', 27:'A', 28:'A', 29:'D', 30:'A',
    31:'B', 32:'C', 33:'B', 34:'C', 35:'C', 36:'B', 37:'A', 38:'C', 39:'B', 40:'C',
    41:'A', 42:'B', 43:'C', 44:'D', 45:'A', 46:'A', 47:'B', 48:'B', 49:'A', 50:'A',
    51:'B', 52:'A', 53:'C', 54:'A', 55:'C', 56:'B', 57:'B', 58:'C', 59:'C', 60:'C',
    61:'A', 62:'B', 63:'B', 64:'A', 65:'B', 66:'C', 67:'C', 68:'A', 69:'B', 70:'D',
    71:'B', 72:'A', 73:'C', 74:'B', 75:'B', 76:'A', 77:'B', 78:'A', 79:'B', 80:'C',
    81:'B', 82:'B', 83:'C', 84:'A', 85:'A', 86:'B', 87:'A', 88:'D', 89:'B', 90:'C',
    91:'B', 92:'D', 93:'B', 94:'A', 95:'B', 96:'A', 97:'B', 98:'C', 99:'A', 100:'C',
    101:'B', 102:'B', 103:'B', 104:'C', 105:'C', 106:'A', 107:'A', 108:'A', 109:'B', 110:'C',
    111:'A', 112:'C', 113:'B', 114:'C', 115:'B', 116:'A', 117:'B', 118:'A', 119:'B', 120:'A',
}

with open('data.json', 'r') as f:
    data = json.load(f)

cw_qs = data['contemporary']
print(f"Total CW questions: {len(cw_qs)}")

for i, q in enumerate(cw_qs):
    q_num = i + 1
    if q_num in answers:
        q['correct'] = letter_to_index[answers[q_num]]

data['contemporary'] = cw_qs

with open('data.json', 'w') as f:
    json.dump(data, f, indent=2)

# Verify
print("CW first 10 correct values:", [cw_qs[i]['correct'] for i in range(10)])
print("Expected:                   [1, 1, 2, 0, 1, 2, 2, 1, 1, 0]")
print("CW last 10 correct values:", [cw_qs[i]['correct'] for i in range(110, 120)])
print("Expected:                   [0, 2, 1, 2, 1, 0, 1, 0, 1, 0]")
