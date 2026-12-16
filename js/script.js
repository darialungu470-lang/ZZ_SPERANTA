const categoryNames = {
    arab: 'Arabske cisla',
    rim: 'Rimske cisla',
    logic: 'Logicky brainstorm'
};

const params = new URLSearchParams(window.location.search);
const category = localStorage.getItem('gameCat') || 'arab';

const level = (params.get('cat') || 'level-1').split('-').pop();
const title = document.getElementById('number_of_level');
title.textContent = `Kategoria - ${categoryNames[category]}; Uloha - ${level}`;