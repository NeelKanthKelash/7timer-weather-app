// eurorbit.clean.js - readable version of your eurorbit.js
(function ($) {
  'use strict';

  const API_URL = 'http://www.7timer.info/bin/api.pl?lon=113.17&lat=23.09&product=astro&output=json';
  const API_PRODUCT = 'astro'; // 7Timer product used in original

  // jQuery elements
  const $citySelect = $('#citySelected');
  const $results = $('#results');
  const $heading = $('#get-results-heading');

  // Map the 7Timer weather token to user text (you can extend with icons)
  const weatherTypeTranslation = {
    'pcloudy': 'partly cloudy',
    'mcloudy': 'mostly cloudy',
    'lightrain': 'light rain',
    'oshower': 'occasional shower',
    'ishower': 'isolated shower',
    'lightsnow': 'light snow',
    'rainsnow': 'rain and snow',
    'tstorm': 'thunderstorm',
    'tsrain': 'thunderstorm with rain'
  };

  // Utility: convert YYYYMMDD (or number/string) -> readable short date
  function formatDate(yyyymmdd) {
    const s = String(yyyymmdd);
    if (/^\d{8}$/.test(s)) {
      const y = +s.slice(0, 4),
            m = +s.slice(4, 6) - 1,
            d = +s.slice(6, 8);
      const dt = new Date(y, m, d);
      return dt.toString().substring(0, 10); // "Wed Sep 24"
    }
    // fallback
    return String(yyyymmdd).substring(0, 10);
  }

  // Render results (expects the parsed JSON response)
  function formatResults(response) {
    const data = (typeof response === 'string') ? JSON.parse(response) : response;

    // 7Timer provides a dataseries array for civillight
    const series = data && data.dataseries ? data.dataseries : null;
    if (!series || !series.length) {
      setNotFoundMessages();
      return;
    }

    $heading.text('7 Day Forecast');

    let html = '<div class="forecast-block row row-cols-7 row-cols-md-7 row-cols-lg-7 g-4">';
    series.slice(0, 7).forEach(item => {
      const dateLabel = formatDate(item.date);
      const code = item.weather || item.we || ''; // safe fallback
      const label = (weatherTypeTranslation[code] || code || '').toUpperCase();
      const maxTemp = item.temp2m && (item.temp2m.max || item.temp2m.max_temp) ? Math.round(item.temp2m.max || item.temp2m.max_temp) : (item.temp2m ? Math.round(item.temp2m) : '');
      const minTemp = item.temp2m && (item.temp2m.min || item.temp2m.min_temp) ? Math.round(item.temp2m.min || item.temp2m.min_temp) : '';

      // Choose an icon filename (fallback to 'cloudy.png') - keep filenames from your images/
      const iconName = (code && code.replace(/(day|night)$/i, '')) || 'cloudy';
      const iconFile = 'images/' + iconName + '.png';

      html += `<div class="col bm-2"><div class="card h-100">`;
      html += `<p class="weather-date">${dateLabel}</p>`;
      html += `<div class="weather-icon-div"><img class="weather-icon" src="${iconFile}" alt="${label}"></div>`;
      html += `<div class="card-body">`;
      html += `<p class="weather-description">${label}</p>`;
      html += `<p class="weather-temperatures">H: ${maxTemp !== '' ? maxTemp + ' ºC' : ''}</p>`;
      html += `<p class="weather-temperatures">L: ${minTemp !== '' ? minTemp + ' ºC' : ''}</p>`;
      html += `</div></div></div>`;
    });
    html += '</div>';

    $results.html(html);
    // re-init bootstrap tooltip if needed
    $('[data-toggle="tooltip"]').tooltip({ trigger: 'hover', delay: { show: 1000, hide: 0 }});
  }

  // Submit request to 7Timer
  let currentXhr = null;
  function submitRequest(lat, lon) {
    // abort previous request if still running
    if (currentXhr && currentXhr.readyState !== 4) {
      try { currentXhr.abort(); } catch (e) {}
    }

    // show loading
    $heading.text('Getting forecast ...');
    $results.text(''); // clear old results

    currentXhr = $.ajax({
      url: API_URL,
      type: 'GET',
      dataType: 'json',
      data: {
        lon: lon,
        lat: lat,
        product: API_PRODUCT,
        output: 'json'
      }
    })
    .done(function(data) {
      formatResults(data);
      toolTipReset();
    })
    .fail(function() {
      $('#search-results-heading').text('An error occurred. Please try again.');
      $results.text('');
    });
  }

  // Parsing helper for the city <option> value, which in your HTML is a JSON string
  function parseCityValue(raw) {
    try {
      return JSON.parse(raw); // expected {lat: "...", lon: "..."}
    } catch (_) {
      // fallback: extract numbers
      const matches = raw.match(/-?\d+\.\d+/g);
      if (matches && matches.length >= 2) return { lat: matches[0], lon: matches[1] };
      return null;
    }
  }

  // UI messages
  function setDataErrorMessages() {
    $heading.text('Oops, the data is wrong for that city. Contact the webmaster.');
    $results.html('');
  }
  function setNotFoundMessages() {
    $('#results').text('Oops, no forecast found, please change city.');
    $heading.text('');
  }

  function toolTipReset() {
    // hide any visible tooltips
    $('.tooltip').tooltip('hide');
  }

  // On form submit - prevent default and trigger selection handler
  $('#query-form').on('submit', function (ev) {
    ev.preventDefault();
    const raw = $citySelect.val();
    const coords = parseCityValue(raw);
    if (!coords) { setNotFoundMessages(); return; }
    const lat = parseFloat(coords.lat), lon = parseFloat(coords.lon);
    // validate ranges
    if (isNaN(lat) || isNaN(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
      setDataErrorMessages();
      return;
    }
    submitRequest(lat, lon);
  });

  // Also run when selection changes
  $citySelect.on('change', function () {
    $('#query-form').trigger('submit');
  });

  // init UI text
  $heading.text('Select a city to see the 7-day forecast.');

})(jQuery);
