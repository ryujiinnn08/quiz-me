import json
import re

# Read data.json
with open('data.json', 'r') as f:
    data = json.load(f)

rizal_qs = data['rizal']

# Read answers
with open('rizal_answers.txt', 'r') as f:
    lines = f.readlines()

letter_to_index = {'A': 0, 'B': 1, 'C': 2, 'D': 3}

answer_map = {}
for line in lines:
    match = re.search(r'^(\d+)\.\s*\*\*(.*?)\)\*\*', line)
    if match:
        num = int(match.group(1))
        letter = match.group(2).strip()
        answer_map[num] = letter_to_index.get(letter, 0)

# Apply answers to rizal list
for i, q in enumerate(rizal_qs):
    # Questions are 1-indexed
    q_num = i + 1
    if q_num in answer_map:
        q['correct'] = answer_map[q_num]
        
data['rizal'] = rizal_qs

with open('data.json', 'w') as f:
    json.dump(data, f, indent=2)

print("Updated rizal questions with correct answers.")
