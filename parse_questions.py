import json
import re

def parse_questions(filepath):
    with open(filepath, 'r') as f:
        text = f.read()
    lines = [line.strip() for line in text.split('\n') if line.strip()]
    
    questions = []
    current_q = None
    
    i = 0
    while i < len(lines):
        line = lines[i]
        
        # skip title
        if 'This is for ' in line:
            i += 1
            continue
            
        # condition for a new question:
        # either starts with a number, or isn't a choice
        # but what if it's a multi-line question?
        # we check if it is a choice
        is_choice = bool(re.match(r'^[A-D][\.\)]', line))
        
        if not is_choice:
            # this is a question text
            if current_q and len(current_q['choices']) > 0:
                questions.append(current_q)
                current_q = None
                
            if current_q is None:
                q_text = re.sub(r'^\d+\.\s*', '', line)
                current_q = {
                    'question': q_text,
                    'choices': [],
                    'correct': 0,
                    'explanation': 'Correct answer needs verification.'
                }
            else:
                current_q['question'] += " " + line
        else:
            if current_q is not None:
                choice_text = re.sub(r'^[A-D][\.\)]\s*', '', line)
                current_q['choices'].append(choice_text)
        
        i += 1
        
    if current_q and len(current_q['choices']) > 0:
        questions.append(current_q)
        
    return questions

cw_qs = parse_questions('contemporary.txt')
rizal_qs = parse_questions('rizal.txt')

# combine them for easier loading, or just dump separate
with open('data.json', 'w') as f:
    json.dump({
        "contemporary": cw_qs,
        "rizal": rizal_qs
    }, f, indent=2)
    
print(f"Parsed {len(cw_qs)} CW and {len(rizal_qs)} Rizal qs")
