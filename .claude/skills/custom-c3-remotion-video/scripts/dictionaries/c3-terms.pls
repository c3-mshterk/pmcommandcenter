<?xml version="1.0" encoding="UTF-8"?>
<!--
  C3 AI Pronunciation Dictionary
  
  This file helps ElevenLabs pronounce C3-specific terms correctly.
  Add your custom brand names, acronyms, and technical terms here.
  
  Usage:
    node generate.js --scenes scenes.json --dictionary c3-terms --output-dir public/audio/
  
  Format:
    <grapheme> = The text as written
    <alias> = How it should be pronounced (phonetic spelling or expanded form)
-->
<lexicon version="1.0" xmlns="http://www.w3.org/2005/01/pronunciation-lexicon"
    alphabet="ipa" xml:lang="en-US">
  
  <!-- C3 AI Brand -->
  <lexeme>
    <grapheme>C3 AI</grapheme>
    <alias>See Three A I</alias>
  </lexeme>
  
  <lexeme>
    <grapheme>C3.ai</grapheme>
    <alias>See Three dot A I</alias>
  </lexeme>
  
  <!-- Common Acronyms -->
  <lexeme>
    <grapheme>AI</grapheme>
    <alias>A I</alias>
  </lexeme>
  
  <lexeme>
    <grapheme>ML</grapheme>
    <alias>M L</alias>
  </lexeme>
  
  <lexeme>
    <grapheme>KPI</grapheme>
    <alias>K P I</alias>
  </lexeme>
  
  <lexeme>
    <grapheme>KPIs</grapheme>
    <alias>K P Is</alias>
  </lexeme>
  
  <lexeme>
    <grapheme>ROI</grapheme>
    <alias>R O I</alias>
  </lexeme>
  
  <lexeme>
    <grapheme>API</grapheme>
    <alias>A P I</alias>
  </lexeme>
  
  <lexeme>
    <grapheme>APIs</grapheme>
    <alias>A P Is</alias>
  </lexeme>
  
  <!-- Technical Terms -->
  <lexeme>
    <grapheme>GenAI</grapheme>
    <alias>Gen A I</alias>
  </lexeme>
  
  <lexeme>
    <grapheme>LLM</grapheme>
    <alias>L L M</alias>
  </lexeme>
  
  <lexeme>
    <grapheme>LLMs</grapheme>
    <alias>L L Ms</alias>
  </lexeme>
  
  <!-- 
    Add your custom terms below:
    
    <lexeme>
      <grapheme>YourBrandName</grapheme>
      <alias>Your Brand Name</alias>
    </lexeme>
  -->
  
</lexicon>
