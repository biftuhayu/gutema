UPDATE `blog_slider_photos`
SET `fitMode` = 'fill'
WHERE `audience` = 'dashboard'
  AND `fitMode` = 'fit';
