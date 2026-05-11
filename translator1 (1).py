# English to Kannada Translator

from deep_translator import GoogleTranslator

# Get input from user
text = input("Enter text in English: ")

# Translate English to Kannada
translated = GoogleTranslator(source='en', target='kn').translate(text)

# Print translated text
print("\nKannada Translation:")
print(translated)